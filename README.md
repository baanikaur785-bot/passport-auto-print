# Auto print Big Photo

A web application for capturing or uploading photos, cropping them to fixed dimensions (9cm x 13cm), and generating print-ready PDFs with Google Drive integration.

## Features

- **Photo Capture**: Take photos directly from your device camera
- **Photo Upload**: Upload existing images with quality preservation
- **Fixed Cropping**: Crop images to exactly 9cm x 13cm dimensions
- **PDF Generation**: Create A4-sized PDFs with the cropped image positioned at center-top
- **HD Quality**: Maintains original HD image quality and DPI with no compression
- **Google Drive Integration**: Upload generated PDFs directly to Google Drive
- **Responsive Design**: Works on desktop and mobile devices

## Setup Instructions

### 1. Google Drive API Setup

To enable Google Drive upload functionality, you need to:

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select an existing one

2. **Enable Google Drive API**
   - In your project, go to "APIs & Services" > "Library"
   - Search for "Google Drive API" and enable it

3. **Create API Credentials**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "API Key"
   - Copy the API key

4. **Create OAuth 2.0 Client ID**
   - Click "Create Credentials" > "OAuth 2.0 Client ID"
   - Select "Web application"
   - Add authorized JavaScript origins (e.g., `http://localhost:3000`)
   - Add authorized redirect URIs
   - Copy the Client ID

### 2. Update Configuration

Edit `script.js` and replace the placeholder values:

```javascript
const API_KEY = 'YOUR_API_KEY'; // Replace with your Google API key
const CLIENT_ID = 'YOUR_CLIENT_ID'; // Replace with your Google Client ID
```

### 3. Run the Application

1. **Local Development**
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   
   # Using PHP
   php -S localhost:8000
   ```

2. **Open in Browser**
   - Navigate to `http://localhost:8000`
   - Grant camera permissions when prompted
   - Allow Google Drive access when uploading

## Usage

### Step 1: Capture or Upload Photo
- Click "📷 Capture Photo" to use your device camera
- Click "📁 Upload Photo" to select an existing image

### Step 2: Crop the Image
- The cropper will maintain a fixed 9:13 aspect ratio
- Adjust the crop area as needed
- Click "✂️ Crop & Generate PDF" to proceed

### Step 3: Preview and Download
- View the generated PDF preview
- Click "💾 Download PDF" to save locally
- Click "☁️ Upload to Google Drive" to save to cloud

## Technical Specifications

### HD Image Quality
- **Input**: Supports all common image formats (JPEG, PNG, WebP, etc.)
- **Camera Capture**: 4K (3840x2160) preferred, minimum HD (1920x1080)
- **Processing**: No compression, maximum quality preservation
- **Output**: Lossless JPEG compression (100% quality, 8K max resolution)
- **Validation**: Automatic quality checking with MP resolution logging

### PDF Specifications
- **Page Size**: A4 (210mm × 297mm)
- **Image Size**: 9cm × 13cm (90mm × 130mm)
- **Position**: Centered horizontally, 5mm (0.5cm) from top
- **Resolution**: Preserves original image DPI

### Browser Support
- Chrome 60+
- Firefox 55+
- Safari 11+
- Edge 79+

## Dependencies

- [jsPDF](https://github.com/parallax/jsPDF) - PDF generation
- [Cropper.js](https://github.com/fengyuanchen/cropperjs) - Image cropping
- [Google Drive API](https://developers.google.com/drive) - Cloud storage
- [PDF.js](https://github.com/mozilla/pdf.js) - PDF preview (optional)

## Security Notes

- API keys should be kept secure and not exposed in production
- Consider using environment variables for sensitive configuration
- Google Drive access requires user consent and can be revoked
- All image processing happens client-side (no server uploads)

## Troubleshooting

### Camera Not Working
- Check browser permissions for camera access
- Ensure using HTTPS or localhost
- Try different camera (front/back) if available

### Google Drive Upload Failing
- Verify API key and client ID are correct
- Check OAuth consent screen configuration
- Ensure redirect URIs match your deployment URL

### Image Quality Issues
- Ensure high-resolution source images
- Check that cropping doesn't remove important areas
- Verify PDF generation maintains expected quality

## License

This project is open source and available under the [MIT License](LICENSE).
