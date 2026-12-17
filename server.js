const express = require('express');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const app = express();
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const upload = multer({ dest: uploadDir });

// सीधे index.html दिखाने के लिए सबसे पक्का रास्ता
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use(express.static(path.join(__dirname, 'public')));

function autoDeleteFiles(filePaths) {
    setTimeout(() => {
        filePaths.forEach((filePath) => {
            if (filePath && fs.existsSync(filePath)) {
                fs.unlink(filePath, () => {});
            }
        });
    }, 10000);
}

const uploadFields = upload.fields([
    { name: 'front', maxCount: 1 },
    { name: 'back', maxCount: 1 },
    { name: 'pdfFile', maxCount: 1 }
]);

app.post('/scan-print', uploadFields, (req, res) => {
    const printType = req.body.printType;
    const colorMode = req.body.colorMode || 'color';
    const copies = parseInt(req.body.copies) || 1;
    const customPages = (req.body.customPages || '').replace(/\s+/g, '');

    if (printType === 'pdf') {
        if (!req.files || !req.files['pdfFile']) return res.status(400).send('कृपया PDF फाइल अपलोड करें।');
        const uploadedPdf = req.files['pdfFile'][0].path;
        autoDeleteFiles([uploadedPdf]);
    } else {
        if (!req.files || !req.files['front']) return res.status(400).send('कृपया Front फोटो अपलोड करें।');
        const frontPath = req.files['front'][0].path;
        const backPath = req.files['back'] ? req.files['back'][0].path : null;
        autoDeleteFiles([frontPath, backPath]);
    }

    res.send(`
        <div style="font-family: Arial; text-align: center; margin-top: 50px; padding: 20px;">
            <h2 style="color: #27ae60;">✅ प्रिंट रिक्वेस्ट सफलतापूर्वक भेज दी गई है!</h2>
            <p style="color: #555;">🔒 सुरक्षा के लिए आपकी फाइल्स 10 सेकंड में सर्वर से अपने आप डिलीट हो जाएंगी।</p>
            <p><strong>प्रकार:</strong> ${colorMode === 'color' ? 'Colour (₹10/पेज)' : 'Black & White (₹5/पेज)'}</p>
            <p><strong>पेज:</strong> ${customPages ? customPages : 'सभी पेज (All)'}</p>
            <p><strong>कॉपी:</strong> ${copies}</p>
            <br>
            <a href="/" style="padding: 12px 24px; background: #3498db; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">नया प्रिंट निकालें</a>
        </div>
    `);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
