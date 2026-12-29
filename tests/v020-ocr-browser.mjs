// Regression superseded by the direct photo / automatic camera flow.
if(process.argv[2]) process.env.TEST_PHOTO=process.argv[2];
await import('./automatic-scanner-browser.mjs');
