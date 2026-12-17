const express = require('express');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(express.static('public'));

const uploadFields = upload.fields([
    { name: 'front', maxCount: 1 },
    { name: 'back', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 }
]);

app.post('/scan-print', uploadFields, (req, res) => {
    const printType = req.body.printType;
    const colorMode = req.body.colorMode || 'bw';
    const copies = parseInt(req.body.copies) || 1;
    const rate = colorMode === 'color' ? 10 : 5;
    const printSetting = colorMode === 'color' ? 'color' : 'monochrome';

    const sendToPrinter = (fileToPrint) => {
        const sumatraPath = path.join(__dirname, 'SumatraPDF.exe');
        if (fs.existsSync(sumatraPath)) {
            const cmd = `"${sumatraPath}" -print-to-default -print-settings "${printSetting},${copies}x" "${fileToPrint}"`;
            exec(cmd, (err) => {
                if (err) console.error('Print Error:', err);
            });
        }
        res.send(`
            <div style="font-family: Arial; text-align: center; margin-top: 50px;">
                <h2 style="color: #27ae60;">✅ प्रिंट कमांड सफलतापूर्वक भेज दी गई है!</h2>
                <p><strong>प्रकार:</strong> ${colorMode === 'color' ? 'Colour (₹10/पेज)' : 'Black & White (₹5/पेज)'}</p>
                <p><strong>कॉपी:</strong> ${copies}</p>
                <br>
                <a href="/" style="padding: 10px 20px; background: #3498db; color: white; text-decoration: none; border-radius: 5px;">नया प्रिंट निकालें</a>
            </div>
        `);
    };

    if (printType === 'pdf') {
        if (!req.files || !req.files['pdfFile']) {
            return res.status(400).send('कृपया PDF फाइल अपलोड करें।');
        }
        const uploadedPdf = req.files['pdfFile'][0].path;
        const finalPdfPath = uploadedPdf + '.pdf';
        fs.renameSync(uploadedPdf, finalPdfPath);
        sendToPrinter(finalPdfPath);
    } else {
        if (!req.files || !req.files['front']) {
            return res.status(400).send('कृपया कम से कम Front फोटो अपलोड करें।');
        }
        const frontPath = req.files['front'][0].path;
        const backPath = req.files['back'] ? req.files['back'][0].path : null;
        const pdfPath = path.join(__dirname, 'uploads', `print_${Date.now()}.pdf`);

        const doc = new PDFDocument({ size: 'A4', margin: 0 });
        const stream = fs.createWriteStream(pdfPath);
        doc.pipe(stream);

        doc.image(frontPath, 175, 130, { fit: [245, 155] });
        if (backPath) {
            doc.image(backPath, 175, 340, { fit: [245, 155] });
        }
        doc.end();

        stream.on('finish', () => {
            sendToPrinter(pdfPath);
        });
    }
});

app.listen(3000, () => {
    console.log('Scan & Print Server running at http://localhost:3000');
});
