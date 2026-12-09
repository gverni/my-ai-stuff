/**
 * Serves the slide deck as a web app.
 * Publish with `npm run release` (see the publish-html-apps-script skill).
 */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('__TITLE__')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    // Allow embedding the web app in other pages (e.g. Google Sites, an iframe).
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
