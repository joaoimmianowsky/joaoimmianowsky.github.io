console.log("Testing bio photo functionality...");

// Check if bio photo options are defined
console.log("bioPhotoOptions:", window.bioPhotoOptions);

// Check if currentBioPhoto is set
console.log("currentBioPhoto:", window.currentBioPhoto);

// Check if applyBioPhoto function exists
console.log("applyBioPhoto function exists:", typeof window.applyBioPhoto === 'function');

// Check if buildBioPhotoOptions function exists
console.log("buildBioPhotoOptions function exists:", typeof window.buildBioPhotoOptions === 'function');

// Check if handleBioPhotoUpload function exists
console.log("handleBioPhotoUpload function exists:", typeof window.handleBioPhotoUpload === 'function');

// Test the functions
try {
    window.buildBioPhotoOptions();
    console.log("buildBioPhotoOptions executed successfully");
} catch (e) {
    console.error("buildBioPhotoOptions failed:", e);
}

try {
    window.loadBioPhoto();
    console.log("loadBioPhoto executed successfully");
} catch (e) {
    console.error("loadBioPhoto failed:", e);
} catch (e) {
    console.error("applyBioPhoto failed:", e);
}