import {mkdirSync,copyFileSync} from 'node:fs';
mkdirSync('public/ocr',{recursive:true});
for(const f of ['tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm'])copyFileSync('node_modules/tesseract.js-core/'+f,'public/ocr/'+f);
copyFileSync('node_modules/tesseract.js/dist/worker.min.js','public/ocr/worker.min.js');
copyFileSync('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','public/ocr/eng.traineddata.gz');
