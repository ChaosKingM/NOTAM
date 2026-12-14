import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const JSZip = require('jszip');
const { parseKmlOrKmzFile, KmlParseError } = require('../src/backend/services/kml-parser.js');
const { app } = require('../src/backend/server.js');

const SAMPLE_KML = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <Style id="polyStyle">
      <LineStyle><color>ff0000ff</color><width>3</width></LineStyle>
      <PolyStyle><color>7f00ff00</color></PolyStyle>
    </Style>
    <Placemark>
      <name>Restricted Zone Alpha</name>
      <description><![CDATA[<b>Active</b> zone <script>alert(1)</script>]]></description>
      <styleUrl>#polyStyle</styleUrl>
      <Polygon>
        <outerBoundaryIs>
          <LinearRing>
            <coordinates>
              -101.4,48.3,0
              -101.2,48.3,0
              -101.2,48.5,0
              -101.4,48.5,0
              -101.4,48.3,0
            </coordinates>
          </LinearRing>
        </outerBoundaryIs>
      </Polygon>
    </Placemark>
    <Placemark>
      <name>Flight Corridor</name>
      <LineString>
        <coordinates>-101.5,48.2,0 -101.1,48.6,0</coordinates>
      </LineString>
    </Placemark>
    <Placemark>
      <name>Tower</name>
      <Point>
        <coordinates>-101.3,48.4,0</coordinates>
      </Point>
    </Placemark>
  </Document>
</kml>`;

const KML_WITH_3D_MODEL = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <Placemark>
      <name>3D Hangar</name>
      <Model>
        <Location><longitude>-101.35</longitude><latitude>48.41</latitude><altitude>0</altitude></Location>
        <Link><href>models/hangar.dae</href></Link>
      </Model>
    </Placemark>
    <Placemark>
      <name>Runway Point</name>
      <Point><coordinates>-101.35,48.41,0</coordinates></Point>
    </Placemark>
  </Document>
</kml>`;

const KML_ONLY_3D_MODEL = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <Placemark>
      <name>Only 3D</name>
      <Model>
        <Location><longitude>-101.35</longitude><latitude>48.41</latitude><altitude>0</altitude></Location>
      </Model>
    </Placemark>
  </Document>
</kml>`;

test('parses valid .kml with Polygon, LineString, Point, styles, and bbox', async () => {
    const result = await parseKmlOrKmzFile({
        originalname: 'airspace.kml',
        mimetype: 'application/vnd.google-earth.kml+xml',
        buffer: Buffer.from(SAMPLE_KML, 'utf8')
    });

    assert.equal(result.fileName, 'airspace.kml');
    assert.equal(result.geojson.type, 'FeatureCollection');
    assert.equal(result.featureCount, 3);
    assert.deepEqual(
        result.geojson.features.map((f) => f.geometry.type),
        ['Polygon', 'LineString', 'Point']
    );
    assert.equal(result.geojson.features[0].properties.name, 'Restricted Zone Alpha');
    assert.ok(result.geojson.features[0].properties.fill, 'Should preserve KML fill style');
    assert.deepEqual(result.bbox, [-101.5, 48.2, -101.1, 48.6]);
    assert.deepEqual(result.warnings, []);
});

test('decompresses valid .kmz in memory preferring doc.kml and falling back to first .kml', async () => {
    const zip1 = new JSZip();
    zip1.file('other.kml', KML_ONLY_3D_MODEL);
    zip1.file('doc.kml', SAMPLE_KML);
    const kmzBuf1 = await zip1.generateAsync({ type: 'nodebuffer' });

    const res1 = await parseKmlOrKmzFile({
        originalname: 'bundle.kmz',
        mimetype: 'application/vnd.google-earth.kmz',
        buffer: kmzBuf1
    });
    assert.equal(res1.featureCount, 3);

    const zip2 = new JSZip();
    zip2.file('nested/custom.kml', SAMPLE_KML);
    const kmzBuf2 = await zip2.generateAsync({ type: 'nodebuffer' });

    const res2 = await parseKmlOrKmzFile({
        originalname: 'nested.kmz',
        mimetype: 'application/zip',
        buffer: kmzBuf2
    });
    assert.equal(res2.featureCount, 3);
});

test('skips 3D <Model> nodes with non-blocking warning when 2D geometries exist', async () => {
    const res = await parseKmlOrKmzFile({
        originalname: 'mixed-3d.kml',
        mimetype: 'text/xml',
        buffer: Buffer.from(KML_WITH_3D_MODEL, 'utf8')
    });

    assert.equal(res.featureCount, 1);
    assert.equal(res.geojson.features[0].geometry.type, 'Point');
    assert.equal(res.warnings.length, 1);
    assert.match(res.warnings[0], /3D model/i);
});

test('rejects invalid, empty, corrupt, XXE, and geometry-less files defensively', async () => {
    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'bad.txt',
                mimetype: 'text/plain',
                buffer: Buffer.from(SAMPLE_KML)
            }),
        (err) => err instanceof KmlParseError && err.code === 'INVALID_EXTENSION'
    );

    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'empty.kml',
                mimetype: 'application/xml',
                buffer: Buffer.alloc(0)
            }),
        (err) => err instanceof KmlParseError && err.code === 'EMPTY_FILE'
    );

    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'corrupt.kmz',
                mimetype: 'application/zip',
                buffer: Buffer.from('not-a-zip-archive')
            }),
        (err) => err instanceof KmlParseError && err.code === 'CORRUPT_KMZ'
    );

    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'xxe.kml',
                mimetype: 'application/xml',
                buffer: Buffer.from('<!DOCTYPE kml [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><kml></kml>')
            }),
        (err) => err instanceof KmlParseError && err.code === 'UNSAFE_XML'
    );

    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'only3d.kml',
                mimetype: 'application/xml',
                buffer: Buffer.from(KML_ONLY_3D_MODEL)
            }),
        (err) => err instanceof KmlParseError && err.code === 'NO_VALID_GEOMETRIES' && err.statusCode === 422
    );

    // Streaming zip-bomb guard: small compressed KMZ whose uncompressed content exceeds 75 MB
    const zipBomb = new JSZip();
    const oversizedPadding = ' '.repeat(76 * 1024 * 1024);
    zipBomb.file('doc.kml', `<kml>${oversizedPadding}</kml>`);
    const zipBombBuf = await zipBomb.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 9 }
    });
    assert.ok(zipBombBuf.length < 1024 * 1024, 'Compressed test archive should remain tiny');
    await assert.rejects(
        () =>
            parseKmlOrKmzFile({
                originalname: 'bomb.kmz',
                mimetype: 'application/vnd.google-earth.kmz',
                buffer: zipBombBuf
            }),
        (err) => err instanceof KmlParseError && err.code === 'KML_TOO_LARGE' && err.statusCode === 413
    );
});

test('POST /api/kml/parse handles stacked multi-file uploads and partial failures cleanly', async () => {
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
        const form = new FormData();
        form.append('files', new Blob([SAMPLE_KML], { type: 'application/vnd.google-earth.kml+xml' }), 'valid.kml');
        form.append('files', new Blob(['<broken'], { type: 'text/xml' }), 'broken.kml');

        const res = await fetch(`${baseUrl}/api/kml/parse`, {
            method: 'POST',
            body: form
        });

        assert.equal(res.status, 200);
        const json = await res.json();
        assert.equal(json.results.length, 1);
        assert.equal(json.results[0].fileName, 'valid.kml');
        assert.equal(json.errors.length, 1);
        assert.equal(json.errors[0].fileName, 'broken.kml');

        // Also check /js/config.js endpoint
        const cfgRes = await fetch(`${baseUrl}/js/config.js`);
        assert.equal(cfgRes.status, 200);
        const cfgTxt = await cfgRes.text();
        assert.match(cfgTxt, /^export const MAPTILER_API_KEY = /);
    } finally {
        server.close();
    }
});
