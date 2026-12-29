# Creator export formats

## Formats to make now

- Landscape PNG: 3840 × 2160 (16:9), suitable for video inserts, editorial illustrations, and social posts.
- Portrait PNG: 2160 × 3840 (9:16), suitable for a full-screen social still or a carousel source panel.
- Silent H.264 MP4 at 1920 × 1080 or 1080 × 1920, 30 fps, 12 Mbps target. Choose four, six or ten seconds.
- Select up to 24 releases across phases. The two rails show logos, optional dates and a custom or automatic heading. Titles drop into place before a final hold. The exported artwork includes a MarvelOrder.com watermark. Trailer clips stay in the title sheet.
- Check dates for the intended market. Confirm permission for third-party marks before distribution.

## Integration and validation

The studio calls `prepare(rows, mode)` from site/export.js once per selection, sky or frame change. Its returned function draws any normalized playback position. The final frame supplies the still. The MP4 encoder loads Mediabunny on demand and supplies timestamps frame by frame. The browser needs an H.264 encoder for video. PNG remains available independently. Missing logos fall back to text.

See the [browser checks](README.md#timeline-studio) for local or preview verification. Physical phones and Safari still need testing.
