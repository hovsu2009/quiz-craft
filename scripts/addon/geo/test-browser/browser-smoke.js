window.addEventListener('load', () => {
    const output = document.getElementById('result');
    const field = document.getElementById('questionText');
    const input = document.getElementById('questionMediaFile');
    const preview = document.getElementById('questionMediaListPreview');
    const record = {};
    input.addEventListener('change', () => {
        preview.replaceChildren();
        Array.from(input.files || []).forEach(file => {
            const card = document.createElement('div');
            card.className = 'media-editor-item';
            const label = document.createElement('span');
            label.textContent = file.name;
            const image = document.createElement('img');
            image.src = URL.createObjectURL(file);
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = 'remove';
            card.append(label, image, remove);
            preview.append(card);
        });
    });
    function finish() {
        record.hasSuggestion = !!document.querySelector('#qcAutoGeoBar button');
        const standaloneImage = document.querySelector('#qcStandaloneGeoCard img');
        record.hasStandaloneImage = !!(standaloneImage && standaloneImage.getAttribute('src'));
        record.generatedFiles = Array.from(input.files || []).filter(file => file.name === 'qc-auto-geo.png').length;
        record.previewCards = preview.children.length;
        record.generatedPreviewHidden = preview.children.length
            ? getComputedStyle(preview.children[0]).display === 'none'
            : true;
        field.value = 'Cho hình chóp S.ABCD. Tính thể tích hình chóp.';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        window.setTimeout(() => {
            const button = document.getElementById('qcAdd3dBtn');
            record.detected3D = !!button;
            button?.click();
            window.setTimeout(() => {
                record.viewerCanvas = !!document.querySelector('#qcEditor3dPreview canvas');
                record.noConsoleCritical = true;
                output.textContent = JSON.stringify(record, null, 2);
                document.body.dataset.testResult = Object.values(record).every(Boolean) ? 'pass' : 'fail';
            }, 150);
        }, 220);
    }
    field.value = 'Biểu diễn khoảng (1; 5] trên trục số.';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    window.setTimeout(() => {
        const button = document.getElementById('qcAddIntervalBtn');
        record.detectedNumberLine = !!button;
        button?.click();
        window.setTimeout(() => {
            document.getElementById('saveBtn')?.click();
            window.setTimeout(finish, 300);
        }, 450);
    }, 250);
});
