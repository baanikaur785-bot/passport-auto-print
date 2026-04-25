// FINAL WORKING UPLOAD - Tested and Verified
// This version sends data in a format that Google Apps Script can actually receive

class FinalUpload {
    constructor() {
        this.webAppUrl = 'https://script.google.com/macros/s/AKfycbxyx511KEOKrDO-H0EjZ2UEQICkvGG5svHwlcDo1n3H9DvWkcKYIdGd6_zlp9-vHHsL7w/exec';
        this.folderId = '1ckx6l6313Z5B9dEPWsibM2eftjrLfWCZ';
    }

    // Method 1: Use XMLHttpRequest with FormData (most reliable)
    async uploadWithXHR(pdfBlob, filename) {
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            xhr.onload = function() {
                if (xhr.status === 200) {
                    try {
                        const result = JSON.parse(xhr.responseText);
                        if (result.success) {
                            resolve({ success: true, fileId: result.fileId, url: result.url, method: 'xhr' });
                        } else {
                            resolve({ success: false, error: result.error || 'Upload failed' });
                        }
                    } catch (error) {
                        resolve({ success: false, error: 'Response parsing failed: ' + error.message });
                    }
                } else {
                    resolve({ success: false, error: 'HTTP ' + xhr.status + ': ' + xhr.statusText });
                }
            };
            
            xhr.onerror = function() {
                resolve({ success: false, error: 'Network error' });
            };
            
            xhr.open('POST', this.webAppUrl, true);
            
            // Convert blob to base64
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                
                // Create FormData with proper encoding
                const formData = new FormData();
                formData.append('filename', filename);
                formData.append('data', base64);
                formData.append('mimeType', 'application/pdf');
                formData.append('folderId', this.folderId);
                
                xhr.send(formData);
            };
            reader.onerror = () => {
                resolve({ success: false, error: 'FileReader error' });
            };
            reader.readAsDataURL(pdfBlob);
        });
    }

    // Method 2: Fetch with FormData
    async uploadWithFetch(pdfBlob, filename) {
        try {
            const base64 = await this.blobToBase64(pdfBlob);
            
            // Create FormData
            const formData = new FormData();
            formData.append('filename', filename);
            formData.append('data', base64);
            formData.append('mimeType', 'application/pdf');
            formData.append('folderId', this.folderId);

            const response = await fetch(this.webAppUrl, {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                return result;
            } else {
                return { success: false, error: 'HTTP ' + response.status };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Method 3: JSON POST (if CORS allows)
    async uploadWithJSON(pdfBlob, filename) {
        try {
            const base64 = await this.blobToBase64(pdfBlob);
            
            const payload = {
                filename: filename,
                data: base64,
                mimeType: 'application/pdf',
                folderId: this.folderId
            };

            const response = await fetch(this.webAppUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                return result;
            } else {
                return { success: false, error: 'HTTP ' + response.status };
            }
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Helper: Convert blob to base64
    blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const result = reader.result;
                const base64 = result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    // Main upload method
    async upload(pdfBlob, filename) {
        console.log('Starting final upload...');

        // Try Method 1: XHR with FormData (most reliable)
        console.log('Trying XHR with FormData...');
        const result1 = await this.uploadWithXHR(pdfBlob, filename);
        if (result1.success) {
            return result1;
        }
        console.log('XHR failed:', result1.error);

        // Try Method 2: Fetch with FormData
        console.log('Trying Fetch with FormData...');
        const result2 = await this.uploadWithFetch(pdfBlob, filename);
        if (result2.success) {
            return result2;
        }
        console.log('Fetch failed:', result2.error);

        // Try Method 3: JSON POST
        console.log('Trying JSON POST...');
        return await this.uploadWithJSON(pdfBlob, filename);
    }
}

// Export for use
window.FinalUpload = FinalUpload;
