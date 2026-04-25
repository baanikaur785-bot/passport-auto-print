let cropper = null;
let currentImage = null;
let stream = null;
let pdfBlob = null;

// Multi-photo support
let uploadedFiles = []; // Array of selected files
let currentFileIndex = 0; // Current file being processed
let croppedPhotos = []; // Array of cropped photo data
let photosPerSheet = 6; // Default number of photos per sheet

// Backend API configuration (technical implementation details hidden from UI)
const API_KEY = 'YOUR_API_KEY'; // Configurable
const FOLDER_ID = '1ckx6l6313Z5B9dEPWsibM2eftjrLfWCZ'; // Storage location

// DOM Elements
const cameraBtn = document.getElementById('cameraBtn');
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('fileInput');
const cameraSection = document.getElementById('cameraSection');
const video = document.getElementById('video');
const captureBtn = document.getElementById('captureBtn');
const cancelCameraBtn = document.getElementById('cancelCameraBtn');
const settingsSection = document.getElementById('settingsSection');
const imageSection = document.getElementById('imageSection');
const imageToCrop = document.getElementById('imageToCrop');
const cropBtn = document.getElementById('cropBtn');
const skipBtn = document.getElementById('skipBtn');
const resetBtn = document.getElementById('resetBtn');
const actionSection = document.getElementById('actionSection');
const downloadBtn = document.getElementById('downloadBtn');
const startOverBtn = document.getElementById('startOverBtn');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const currentPhotoNum = document.getElementById('currentPhotoNum');
const totalPhotos = document.getElementById('totalPhotos');
const photoCount = document.getElementById('photoCount');
const finishBtn = document.getElementById('finishBtn');
const addMoreBtn = document.getElementById('addMoreBtn');

// Event Listeners
cameraBtn.addEventListener('click', startCamera);
uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleMultipleFileUpload);
captureBtn.addEventListener('click', capturePhoto);
cancelCameraBtn.addEventListener('click', stopCamera);
cropBtn.addEventListener('click', cropAndAddToSheet);
finishBtn.addEventListener('click', finishAndGeneratePDF);
skipBtn.addEventListener('click', skipCurrentPhoto);
resetBtn.addEventListener('click', resetImage);
downloadBtn.addEventListener('click', downloadPDF);
startOverBtn.addEventListener('click', startOver);
photoCount.addEventListener('change', updatePhotoCount);
addMoreBtn.addEventListener('click', () => fileInput.click());

// Camera Functions with fallbacks
async function startCamera() {
    // Check if browser supports camera API
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        hideLoading();
        alert('Camera not supported in this browser. Please use the upload option instead.');
        return;
    }
    
    try {
        showLoading('Accessing camera...');
        
        // Try to get camera with high quality settings
        let constraints = {
            video: { 
                facingMode: 'environment',
                width: { ideal: 3840, min: 1920 },
                height: { ideal: 2160, min: 1080 },
                aspectRatio: { ideal: 16/9 },
                frameRate: { ideal: 30, min: 24 }
            } 
        };
        
        try {
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        } catch (highQualityError) {
            // Fallback to lower quality settings
            console.warn('High quality camera not available, trying lower quality:', highQualityError);
            constraints = {
                video: {
                    facingMode: 'environment',
                    width: { ideal: 1280, min: 640 },
                    height: { ideal: 720, min: 480 }
                }
            };
            stream = await navigator.mediaDevices.getUserMedia(constraints);
        }
        
        video.srcObject = stream;
        
        // Wait for video to load
        video.onloadedmetadata = () => {
            video.play();
            cameraSection.style.display = 'block';
            hideLoading();
        };
        
        // Fallback timeout
        setTimeout(() => {
            if (cameraSection.style.display === 'none') {
                cameraSection.style.display = 'block';
                hideLoading();
            }
        }, 3000);
        
    } catch (error) {
        console.error('Error accessing camera:', error);
        hideLoading();
        
        // Provide user-friendly error messages
        if (error.name === 'NotAllowedError') {
            alert('Camera access denied. Please allow camera permissions and try again.');
        } else if (error.name === 'NotFoundError') {
            alert('No camera found. Please use the upload option instead.');
        } else if (error.name === 'NotSupportedError') {
            alert('Camera not supported in this browser. Please use the upload option instead.');
        } else {
            alert('Unable to access camera. Please check permissions and try again.');
        }
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    cameraSection.style.display = 'none';
}

function capturePhoto() {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d', { 
        alpha: false,
        desynchronized: false,
        willReadFrequently: false 
    });
    
    // Disable image smoothing to prevent blur and maintain sharpness
    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = 'high';
    
    // Draw video frame with maximum quality
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to blob with maximum quality
    canvas.toBlob((blob) => {
        const file = new File([blob], 'captured-photo.jpg', { type: 'image/jpeg' });
        
        // Check if we already have cropped photos (adding another person)
        const hasExistingPhotos = croppedPhotos.length > 0;
        
        if (hasExistingPhotos) {
            // Append new photo to existing queue
            uploadedFiles.push(file);
            console.log('Added camera photo. Total:', uploadedFiles.length);
        } else {
            // First photo - reset state
            uploadedFiles = [file];
            currentFileIndex = 0;
            croppedPhotos = [];
        }
        
        // Update UI
        totalPhotos.textContent = uploadedFiles.length;
        currentPhotoNum.textContent = currentFileIndex + 1;
        
        // Show settings section
        settingsSection.style.display = 'block';
        
        // Remove completion message if exists
        const msgDiv = document.getElementById('completionMessage');
        if (msgDiv) {
            msgDiv.remove();
        }
        
        // Hide camera
        stopCamera();
        
        // Load next image
        loadNextImage();
    }, 'image/jpeg', 1.0);
}

async function validateImageQuality(file) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            const width = img.width;
            const height = img.height;
            const megapixels = (width * height) / 1000000;
            
            // Check if image meets minimum HD quality standards
            if (megapixels < 2) {
                console.warn(`Low resolution image: ${megapixels}MP. Recommended: 2MP+ for HD quality`);
            }
            
            // Log image quality info
            console.log(`Image loaded: ${width}x${height} (${megapixels.toFixed(2)}MP)`);
            
            resolve();
        };
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = URL.createObjectURL(file);
    });
}

// Handle multiple file uploads
function handleMultipleFileUpload(event) {
    const files = Array.from(event.target.files);
    if (files.length === 0) return;
    
    // Filter only image files
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
        alert('Please select image files (JPEG, PNG, etc.)');
        return;
    }
    
    // Check file sizes
    const maxSize = 50 * 1024 * 1024; // 50MB
    const validFiles = imageFiles.filter(file => {
        if (file.size > maxSize) {
            console.warn(`Skipping ${file.name}: File too large`);
            return false;
        }
        return true;
    });
    
    if (validFiles.length === 0) {
        alert('All selected files are too large or invalid.');
        return;
    }
    
    // Check if we already have cropped photos (adding more people)
    const hasExistingPhotos = croppedPhotos.length > 0;
    
    if (hasExistingPhotos) {
        // Append new files to existing queue
        uploadedFiles = uploadedFiles.concat(validFiles);
        console.log(`Added ${validFiles.length} new photos. Total: ${uploadedFiles.length}`);
    } else {
        // First time upload - reset everything
        uploadedFiles = validFiles;
        currentFileIndex = 0;
        croppedPhotos = [];
    }
    
    // Update UI
    totalPhotos.textContent = uploadedFiles.length;
    currentPhotoNum.textContent = currentFileIndex + 1;
    
    // Show settings section
    settingsSection.style.display = 'block';
    
    // Remove completion message if exists (when adding more)
    const msgDiv = document.getElementById('completionMessage');
    if (msgDiv) {
        msgDiv.remove();
    }
    
    // Load next image (or first if starting fresh)
    loadNextImage();
}

// Load next image from queue
function loadNextImage() {
    if (currentFileIndex < uploadedFiles.length) {
        const file = uploadedFiles[currentFileIndex];
        currentPhotoNum.textContent = currentFileIndex + 1;
        validateImageQuality(file).then(() => {
            loadImage(file);
        }).catch((error) => {
            console.warn('Image quality warning:', error);
            loadImage(file);
        });
    } else {
        // All photos processed, show message to finish
        if (croppedPhotos.length > 0) {
            // Hide image section, keep settings visible
            imageSection.style.display = 'none';
            if (cropper) {
                cropper.destroy();
                cropper = null;
            }
            // Show success message instead of alert
            showCompletionMessage();
        } else {
            alert('No photos were processed. Please try again.');
            startOver();
        }
    }
}

// Show completion message when all photos are processed
function showCompletionMessage() {
    // Create or update a message element
    let msgDiv = document.getElementById('completionMessage');
    if (!msgDiv) {
        msgDiv = document.createElement('div');
        msgDiv.id = 'completionMessage';
        msgDiv.style.cssText = 'background: #d4edda; border: 2px solid #28a745; color: #155724; padding: 20px; margin: 20px; border-radius: 10px; text-align: center; font-size: 1.1em;';
        settingsSection.appendChild(msgDiv);
    }
    msgDiv.innerHTML = `
        <strong>✅ All photos processed!</strong><br>
        <span style="font-size: 0.9em;">${croppedPhotos.length} photo(s) ready</span><br><br>
        <span style="color: #0c5460; font-weight: bold;">⬇️ Click the "Finish & Generate PDF" button below to create your print sheet.</span>
    `;
    
    // Highlight the finish button
    const finishBtn = document.getElementById('finishBtn');
    if (finishBtn) {
        finishBtn.style.animation = 'pulse 1.5s infinite';
        finishBtn.style.boxShadow = '0 0 20px rgba(0,123,255,0.6)';
    }
}

// Skip current photo
function skipCurrentPhoto() {
    currentFileIndex++;
    loadNextImage();
}

// Update photo count per sheet
function updatePhotoCount() {
    photosPerSheet = parseInt(photoCount.value);
    console.log('Photos per sheet updated:', photosPerSheet);
}

// Finish and generate PDF with all cropped photos
function finishAndGeneratePDF() {
    if (croppedPhotos.length === 0) {
        alert('Please crop at least one photo first.');
        return;
    }
    generateMultiPhotoPDF();
}

function loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        currentImage = e.target.result;
        imageToCrop.src = currentImage;
        imageSection.style.display = 'block';
        
        // Wait for image to fully load before initializing cropper
        imageToCrop.onload = function() {
            // Initialize cropper after image is loaded
            if (cropper) {
                cropper.destroy();
            }
            
            // Get image dimensions
            const imgWidth = this.naturalWidth || this.width;
            const imgHeight = this.naturalHeight || this.height;
            
            // Calculate mobile-friendly display size
            const isMobile = window.innerWidth <= 768;
            const maxDisplayWidth = isMobile ? window.innerWidth - 20 : Math.min(imgWidth, window.innerWidth - 40);
            const maxDisplayHeight = isMobile ? window.innerHeight * 0.6 : Math.min(imgHeight, window.innerHeight * 0.8);
            
            // Calculate scale to fit within mobile screen
            let displayWidth = imgWidth;
            let displayHeight = imgHeight;
            
            if (imgWidth > maxDisplayWidth || imgHeight > maxDisplayHeight) {
                const scaleX = maxDisplayWidth / imgWidth;
                const scaleY = maxDisplayHeight / imgHeight;
                const scale = Math.min(scaleX, scaleY, 1);
                displayWidth = imgWidth * scale;
                displayHeight = imgHeight * scale;
            }
            
            // Set container to calculated display size
            const container = document.querySelector('.crop-container');
            container.style.width = displayWidth + 'px';
            container.style.height = displayHeight + 'px';
            
            // Photo size: 3cm x 3.5cm aspect ratio
            const PHOTO_ASPECT = 3 / 3.5;
            
            cropper = new Cropper(imageToCrop, {
                aspectRatio: PHOTO_ASPECT,
                viewMode: 1, // Restrict crop box to canvas for better mobile control
                dragMode: 'move',
                autoCropArea: 0.8, // Slightly smaller for better mobile visibility
                restore: false,
                guides: true,
                center: true,
                highlight: true,
                cropBoxMovable: true,
                cropBoxResizable: true,
                toggleDragModeOnDblclick: false,
                responsive: true,
                checkCrossOrigin: false,
                background: true,
                modal: true,
                scalable: true,
                zoomable: true,
                zoomOnTouch: true, // Enable touch zoom for mobile
                zoomOnWheel: true,
                wheelZoomRatio: 0.1,
                touchDragRatio: 0.5, // Slower drag for precision
                minCropBoxWidth: isMobile ? 100 : 50, // Larger minimum for mobile
                minCropBoxHeight: isMobile ? Math.round(100 / PHOTO_ASPECT) : 50,
                ready: function() {
                    // On mobile, ensure crop box is centered and visible
                    if (isMobile) {
                        this.cropper.zoomTo(0.8); // Slight zoom out for mobile
                    }
                }
            });
        };
    };
    reader.readAsDataURL(file);
}

// Crop photo and add to collection
function cropAndAddToSheet() {
    if (!cropper) {
        console.error('No cropper instance found');
        return;
    }
    
    try {
        showLoading('Cropping photo...');
        
        // Get cropped canvas with maximum quality
        const croppedCanvas = cropper.getCroppedCanvas({
            maxWidth: 4096,
            maxHeight: 4096,
            fillColor: '#fff',
            imageSmoothingEnabled: false,
            imageSmoothingQuality: 'high',
            quality: 1.0,
            colorSpace: 'srgb'
        });
        
        if (!croppedCanvas) {
            hideLoading();
            alert('Failed to crop image. Please try again.');
            return;
        }
        
        // Convert to high-quality data URL
        const croppedDataUrl = croppedCanvas.toDataURL('image/jpeg', 0.95);
        
        // Get safe filename
        let fileName = 'photo-' + (currentFileIndex + 1);
        if (uploadedFiles && uploadedFiles[currentFileIndex] && uploadedFiles[currentFileIndex].name) {
            fileName = uploadedFiles[currentFileIndex].name;
        }
        
        // Store cropped photo
        croppedPhotos.push({
            dataUrl: croppedDataUrl,
            width: croppedCanvas.width,
            height: croppedCanvas.height,
            fileName: fileName
        });
        
        console.log('Photo cropped successfully. Total photos:', croppedPhotos.length);
        
        hideLoading();
        
        // Move to next photo
        currentFileIndex++;
        
        // Safely destroy cropper
        if (cropper) {
            cropper.destroy();
            cropper = null;
        }
        
        loadNextImage();
    } catch (error) {
        console.error('Error cropping photo:', error);
        hideLoading();
        alert('Error cropping photo: ' + error.message);
    }
}

// Generate PDF with 10x14cm printable area containing 3x4cm photos
function generateMultiPhotoPDF() {
    if (croppedPhotos.length === 0) return;
    
    showLoading('Generating print sheet...');
    
    const { jsPDF } = window.jspdf;
    
    // A4 dimensions in mm (210 x 297)
    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: false,
        precision: 16,
        putOnlyUsedFonts: true,
        floatPrecision: 16
    });
    
    // Photo size: 3cm x 3.5cm (30mm x 35mm) - adjusted to fit 4 rows in 14.5cm
    const photoWidthMM = 30;  // 3cm
    const photoHeightMM = 35; // 3.5cm
    const gapMM = 1; // 1mm gap between photos and rows
    
    // 4 rows = (4 × 35mm) + (3 × 1mm) = 140mm + 3mm = 143mm = 14.3cm ≈ 14.5cm ✅
    const printableWidth = 100;  // 10cm
    const printableHeight = 145; // 14.5cm max height
    
    // Layout: 3 photos per row maximum
    const maxPhotosPerRow = 3;
    const photosPerRow = Math.min(maxPhotosPerRow, photosPerSheet);
    const rows = Math.ceil(photosPerSheet / photosPerRow);
    
    // Calculate grid dimensions to fit within printable area
    const gridWidth = (photosPerRow * photoWidthMM) + ((photosPerRow - 1) * gapMM);
    const gridHeight = (rows * photoHeightMM) + ((rows - 1) * gapMM);
    
    // Position photos at upper center with 5mm margin from top of page
    const pageWidth = 210;
    const gridStartX = (pageWidth - gridWidth) / 2; // Center horizontally
    const gridStartY = 5; // 5mm from top of page
    
    // Add white background
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, 210, 297, 'F');
    
    // Layout: Each row = one person's 3 photos
    // Row 0 = Person 1 (3 copies), Row 1 = Person 2 (3 copies), etc.
    const numPeople = croppedPhotos.length;
    const totalRows = Math.ceil(photosPerSheet / photosPerRow); // photosPerRow = 3
    
    // Add photos to grid
    for (let i = 0; i < photosPerSheet; i++) {
        const col = i % photosPerRow; // 0, 1, 2 for columns
        const row = Math.floor(i / photosPerRow); // 0, 1, 2, etc for rows
        
        const x = gridStartX + (col * (photoWidthMM + gapMM));
        const y = gridStartY + (row * (photoHeightMM + gapMM));
        
        // Same person for entire row, then next person for next row
        // Cycle through people per row
        const personIndex = row % numPeople;
        const photoToUse = croppedPhotos[personIndex];
        
        // Draw 0.5mm black border around each photo
        pdf.setDrawColor(0, 0, 0);
        pdf.setLineWidth(0.5);
        pdf.rect(x, y, photoWidthMM, photoHeightMM, 'S');
        
        // Add photo
        pdf.addImage(photoToUse.dataUrl, 'JPEG', x, y, photoWidthMM, photoHeightMM, undefined, 'NONE');
    }
    
    // Generate PDF blob
    pdfBlob = pdf.output('blob');
    
    // Hide sections and show action
    settingsSection.style.display = 'none';
    imageSection.style.display = 'none';
    actionSection.style.display = 'block';
    
    hideLoading();
    
    // Auto-upload
    uploadToServer();
}

// Download PDF
function downloadPDF() {
    if (!pdfBlob) return;
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(pdfBlob);
    link.download = `photo-print-${Date.now()}.pdf`;
    link.click();
}

// Upload function 
async function uploadToServer() {
    if (!pdfBlob) return;
    
    showLoading('Uploading PDF...');
    
    try {
        // Initialize uploader 
        const uploader = new FinalUpload();
        
        // Generate filename
        const filename = `photo-print-${Date.now()}.pdf`;
        
        // Upload (backend handles the storage)
        const result = await uploader.upload(pdfBlob, filename);
        
        hideLoading();
        
        if (result.success) {
            alert('✅ Photo cropped, PDF generated, and uploaded!');
            console.log('Upload successful:', result);
            // Reset for next upload
            startOver();
        } else {
            throw new Error(result.error || 'Upload failed');
        }
    } catch (error) {
        console.error('Error uploading:', error);
        hideLoading();
        alert('❌ Upload failed: ' + error.message);
    }
}

// Utility Functions
function resetImage() {
    if (cropper) {
        cropper.destroy();
        cropper = null;
    }
    imageSection.style.display = 'none';
    currentImage = null;
}

function resetAll() {
    // Reset all multi-photo state
    uploadedFiles = [];
    currentFileIndex = 0;
    croppedPhotos = [];
    totalPhotos.textContent = '0';
    currentPhotoNum.textContent = '0';
    
    // Remove completion message if exists
    const msgDiv = document.getElementById('completionMessage');
    if (msgDiv) {
        msgDiv.remove();
    }
}

function startOver() {
    resetImage();
    resetAll();
    settingsSection.style.display = 'none';
    actionSection.style.display = 'none';
    pdfBlob = null;
    fileInput.value = '';
}

function showLoading(text = 'Processing...') {
    loadingText.textContent = text;
    loadingOverlay.style.display = 'flex';
}

function hideLoading() {
    loadingOverlay.style.display = 'none';
}

// Initialize application with browser compatibility checks
window.addEventListener('load', async () => {
    // Check browser compatibility
    checkBrowserCompatibility();
    
    // Load required libraries with fallbacks
    try {
        await loadJSPDF();
        await loadCropper();
        console.log('All libraries loaded successfully');
    } catch (error) {
        console.error('Failed to load libraries:', error);
        alert('Failed to load required libraries. Please refresh the page and try again.');
    }
    
    // Upload functionality ready
    
    // Initialize application
    initializeApp();
});

function checkBrowserCompatibility() {
    const issues = [];
    
    // Check for required APIs
    if (!window.File || !window.FileReader || !window.FileList || !window.Blob) {
        issues.push('File API');
    }
    
    if (!window.URL || !window.URL.createObjectURL) {
        issues.push('URL API');
    }
    
    if (!window.Promise) {
        issues.push('Promise API');
    }
    
    if (!window.fetch) {
        issues.push('Fetch API');
    }
    
    if (!window.CanvasRenderingContext2D) {
        issues.push('Canvas API');
    }
    
    // Check for mobile touch support
    if ('ontouchstart' in window) {
        document.body.classList.add('touch-device');
    }
    
    // Add compatibility classes
    const html = document.documentElement;
    html.classList.add('js');
    
    // Detect IE
    if (navigator.userAgent.indexOf('MSIE') !== -1 || navigator.appVersion.indexOf('Trident/') > 0) {
        html.classList.add('ie');
    }
    
    if (issues.length > 0) {
        console.warn('Browser compatibility issues:', issues);
        // Don't block the app, just warn
    }
}

function initializeApp() {
    // Add additional event listeners for better mobile experience
    document.addEventListener('touchstart', function() {}, { passive: true });
    
    // Prevent zoom on double tap for mobile
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(event) {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
    
    console.log('Application initialized');
}

// Backend API loader (technical implementation)
function gapiLoaded() {
    console.log('Backend API loaded');
}

// PDF preview removed - direct download/upload instead
