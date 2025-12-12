// ================= GLOBAL STATE AND VARIABLES =================
let isPlaying = false;
let fileUploaded = false;
let currentFile = null;
let currentFileName = "Hello";
let currentTime = 0;
let isMuted = false;
let volume = 0.7;
let mainWaveColor = [255, 255, 255]; // Start white
let lastBassHit = 0;

// Button positions for hit testing
let prevButtonRect, playButtonRect, stopButtonRect, nextButtonRect;
let muteButtonRect, uploadButtonRect;
let sliderRect;

// Sound and playback variables
let sound;
let soundLoaded = false;
let fileInput;

// --- Color Palette  ---
const C_GRAY_FACE = 192; 
const C_BLUE_TOP = 65;
const C_BLUE_BOT = 25;
const C_ORANGE_SCREEN = 221;
const C_ORANGE_STATUS = 170;
const C_TEXT_BEIGE = 200;

function setup() {
  createCanvas(800, 600);
  textFont('Courier New');
  
  // Create file input element
  fileInput = createFileInput(handleFile);
  fileInput.hide();
  
  // Check if p5.sound is available
  console.log("p5.SoundFile available:", typeof p5.SoundFile !== 'undefined');
  
  calculateButtonPositions();
}

function calculateButtonPositions() {
  const winX = 50;
  const winY = 50;
  const winW = 700;
  const winH = 500;
  const controlPanelH = 100;
  const cpY = winH - controlPanelH;
  const btnSize = 60;
  const btnY = winY + cpY + (controlPanelH - btnSize) / 2;
  const spacing = 15;
  
  // Calculate button positions (relative to canvas)
  let playX = winX + 25 + btnSize + spacing;
  
  prevButtonRect = { x: winX + 25, y: btnY, w: btnSize, h: btnSize };
  playButtonRect = { x: playX, y: btnY, w: btnSize, h: btnSize };
  stopButtonRect = { x: playX + btnSize + spacing, y: btnY, w: btnSize, h: btnSize };
  nextButtonRect = { x: playX + 2*(btnSize + spacing), y: btnY, w: btnSize, h: btnSize };
  
  // Calculate slider position
  let sliderX = winX + 25 + 4*(btnSize + spacing) + spacing*2;
  let sliderY = btnY + (btnSize - 30) / 2;
  sliderRect = { x: sliderX, y: sliderY, w: 160, h: 30 };
  
  // Calculate mute button position
  let muteX = sliderX + 160 + spacing*2;
  muteButtonRect = { x: muteX, y: btnY, w: btnSize, h: btnSize };
  
  // Calculate upload button position
  uploadButtonRect = { x: muteX + btnSize + spacing, y: btnY, w: btnSize, h: btnSize };
}

function draw() {
  background(30); 

  // ================= LAYOUT DEFINITIONS & COLORS =================
  const winX = 50;
  const winY = 50;
  const winW = 700;
  const winH = 500;
  const titleBarH = 40;
  const controlPanelH = 100;
  const contentAreaH = winH - titleBarH - controlPanelH;
  
  // Colors
  const C_BLUE_TOP_C = color(C_BLUE_TOP, 105, 225);
  const C_BLUE_BOT_C = color(C_BLUE_BOT, 25, 112);
  const C_ORANGE_SCREEN_C = color(C_ORANGE_SCREEN, 132, 22);
  const C_ORANGE_STATUS_C = color(C_ORANGE_STATUS, 100, 15);
  const C_TEXT_BEIGE_C = color(C_TEXT_BEIGE, 150, 100);

  push();
  translate(winX, winY);

  // ================= 1. MAIN WINDOW FRAME =================
  drawRetroContainer(0, 0, winW, winH, true);
  
  // 2. TITLE BAR SECTION 
  const titleContentW = winW - 8;
  const titleContentH = titleBarH - 4;
  noStroke(); fill(C_GRAY_FACE);
  rect(4, 4, titleContentW, titleContentH);
  
  drawRetroInset(6, 6, titleContentW - 4, titleContentH - 4);
  //Create darker and lighter versions of the blue for horizontal gradient
let C_BLUE_DARK = color(C_BLUE_TOP - 20, 85, 205); // Darker blue
let C_BLUE_LIGHT = color(C_BLUE_TOP + 30, 125, 245); // Lighter blue
drawHorizontalGradient(8, 8, titleContentW - 8, titleContentH - 8, C_BLUE_DARK, C_BLUE_LIGHT);
  
  // Title Buttons 
  const tBtnSize = 18;
  const tBtnY = 8 + (titleContentH - 8 - tBtnSize) / 2;
  let tBtnX = 6 + 2;
  drawColoredButton(tBtnX, tBtnY, tBtnSize, color(220, 50, 50)); 
  tBtnX += tBtnSize + 6;
  drawColoredButton(tBtnX, tBtnY, tBtnSize, color(220, 220, 50)); 
  tBtnX += tBtnSize + 6;
  drawColoredButton(tBtnX, tBtnY, tBtnSize, color(50, 220, 50)); 

  // 3. DISPLAY SCREEN AREA 
  const screenAreaY = titleBarH;
  drawRetroContainer(0, screenAreaY, winW, contentAreaH, false);
  
  const screenInsetX = 6;
  const screenInsetY = screenAreaY + 6;
  const screenInsetW = winW - 12;
  const screenInsetH = contentAreaH - 12;
  
  drawRetroInset(screenInsetX, screenInsetY, screenInsetW, screenInsetH);
  
  const statusBarH = 70;
  const mainDisplayH = screenInsetH - statusBarH - 4;
  
    // Main display area - Audio Visualizer
    fill(C_ORANGE_SCREEN_C);
    rect(screenInsetX + 2, screenInsetY + 2, screenInsetW - 4, mainDisplayH);
    
    // Display file info with character limit
    fill(180, 100, 30);
    textSize(24);
    textAlign(CENTER);
    
  
    let displayName = currentFileName;
    if (displayName.length > 18) {
      displayName = displayName.substring(0, 33) + "...";
    }
    
    
    
// Audio visualizer - Simplified Julia Set with Constrained Radio Waves
    if (soundLoaded && sound && sound.isLoaded()) {
      // Create FFT analyzer if needed
      if (!window.fftAnalyzer) {
        window.fftAnalyzer = new p5.FFT(0.9, 256);
      }
      
      // Analyze the audio
      let spectrum = window.fftAnalyzer.analyze();
      
      // Get frequency ranges with more sensitivity
      let bass = 0, mid = 0, treble = 0;
      for (let i = 0; i < spectrum.length; i++) {
        if (i < 15) bass += spectrum[i] * 1.5;
        else if (i < 60) mid += spectrum[i] * 2.2;
        else treble += spectrum[i];
      }
      bass /= 85;
      mid /= 45;
      treble /= spectrum.length - 80;

//------- COLOUR CHANGE--------------------------------------------------------->
if (bass > 50 && frameCount - lastBassHit > 10) { // 10 frames debounce
  // Pick a random color on each hit
  mainWaveColor = [random(255), random(255), random(255)];
  lastBassHit = frameCount;
}
      




      // Calculate overall energy for reactive effects
      let totalEnergy = 0;
      for (let i = 0; i < spectrum.length; i++) {
        totalEnergy += spectrum[i];
      }
      totalEnergy /= spectrum.length;
      
      // Draw visualizer area
      const vizX = screenInsetX + 20;
      const vizY = screenInsetY + 60;
      const vizW = screenInsetW - 40;
      const vizH = mainDisplayH - 90;
      const vizTop = vizY;
      const vizBottom = vizY + vizH;
      
      // Background for visualizer
      fill(200, 120, 40, 30);
      noStroke();
      rect(vizX, vizY, vizW, vizH);
      
           // ===== CONSTRAINED RADIO WAVE BACKGROUND LAYER =====
           push();
           translate(vizX, vizY + vizH/2);
 
           for (let wave = 0; wave < 4; wave++) {
             let maxWaveHeight = vizH * 0.85; 
             let waveHeight = maxWaveHeight * (0.6 + wave * 0.1) * (1 + totalEnergy/255 * 0.8);
             let waveSpeed = 0.055 + wave * 0.10;
             let waveOffset = wave * 80;
             
             // Radio wave color
             let alpha = 90 - wave * 15 + totalEnergy * 0.5;
             stroke(170, 85, 33, alpha);
             strokeWeight(2 - wave * 0.3);
             noFill();
             
             beginShape();
             for (let x = 0; x <= vizW; x += 1.5) {
               let spectrumIndex = Math.floor(map(x, 0, vizW, 0, spectrum.length - 1));
               let audioValue = spectrum[spectrumIndex] / 255;
               
               let bassBoost = bass/255 * 0.5;
               
               let timeOffset = frameCount * waveSpeed;
               let baseFrequency = 0.04 + wave * 0.01;
               let baseY = sin((x + timeOffset + waveOffset) * baseFrequency) * waveHeight * 0.5;
               
               // CONSTRAINED audio modulation - limited to waveHeight
               let audioMod = sin((x + timeOffset * 5) * 0.03) * waveHeight * 0.5 * (audioValue + bassBoost);
               
               // Constrain y to stay within visualizer bounds
               let y = baseY + audioMod;
               y = constrain(y, -vizH/2 + 5, vizH/2 - 5); // Keep within bounds
               
               vertex(x, y);
             }
             endShape();
           }
      
      let dotCount = 22; // Fewer dots for cleaner look
      for (let i = 0; i < dotCount; i++) {
        let x = map(i, 0, dotCount - 1, 0, vizW);
        let time = frameCount * 0.015 + i * 0.3;
        let spectrumIndex = Math.floor(map(i, 0, dotCount - 1, 0, spectrum.length - 1));
        let audioValue = spectrum[spectrumIndex] / 255;
        
        // Constrained vertical movement
        let maxMovement = vizH * 0.55;
        let y = sin(time * 1.5) * maxMovement * (audioValue + bass/255 * 0.2);
        y = constrain(y, -vizH/2 + 30, vizH/2 - 30); // Constrain to bounds
        

      // ===== MAIN SINE WAVE LINE ====================================
      push();
      translate(0, 0); // Reset translation
      
      noFill();
      strokeWeight(5);
      let lineHue = (frameCount * 3) % 360;
      stroke(mainWaveColor[0], mainWaveColor[1], mainWaveColor[2], 220);
      
      beginShape();
      for (let x = 0; x <= vizW; x += 6) {
        let spectrumIndex = Math.floor(map(x, 0, vizW, 0, spectrum.length - 1));
        let audioValue = spectrum[spectrumIndex] / 255;
        
        
        let time = frameCount * 0.06;
        
        let base = sin(x * 0.05 + time) * 15;
        let bassMove = sin(x * 0.02 + time * 3) * 25 * (bass/255);
        let midMove = sin(x * 0.09 + time * 5) * 20 * (mid/255);
        let jitter = random(-55, 5) * audioValue;
        
        let y = base + bassMove + midMove + jitter;
        y = constrain(y, -vizH/3 + 20, vizH/2 - 20);
        
        vertex(x, y);
      }
      endShape();
      pop();



        let dotSize = 3 + audioValue * 6;
        
        // Carrier wave dots
        let dotAlpha = 120 + audioValue * 80;
        fill(170, 85, 33, dotAlpha);
        noStroke();
        ellipse(x, y, dotSize, dotSize);
        
        // Connection lines
        if (i > 0 && audioValue > 0.1) {
          let prevX = map(i - 1, 0, dotCount - 1, 0, vizW);
          let prevTime = frameCount * 0.015 + (i - 1) * 0.3;
          let prevSpectrumIndex = Math.floor(map(i - 1, 0, dotCount - 1, 0, spectrum.length - 1));
          let prevAudioValue = spectrum[prevSpectrumIndex] / 255;
          let prevY = sin(prevTime * 1.5) * maxMovement * (prevAudioValue + bass/255 * 0.2);
          prevY = constrain(prevY, -vizH/2 + 15, vizH/2 - 15);
          
          stroke(170, 85, 33, 60 + audioValue * 50);
          strokeWeight(1 + audioValue);
          line(prevX, prevY, x, y);
        }
      }
      pop();
      
      
      
      // WHITE progress bar at the bottom
      if (sound.isPlaying()) {
        let progress = sound.currentTime() / sound.duration();
        let progressBarHeight = 4;
        let progressBarY = vizY + vizH - progressBarHeight - 5;
        
        // Progress bar background
        fill(100, 80, 40, 180);
        noStroke();
        rect(vizX, progressBarY, vizW, progressBarHeight, 2);
        
        // White progress fill
        fill(255, 255, 255, 240);
        rect(vizX, progressBarY, vizW * progress, progressBarHeight, 2);
        
        // White playhead indicator
        let playheadX = vizX + (vizW * progress);
        fill(255, 255, 255);
        noStroke();
        ellipse(playheadX, progressBarY + progressBarHeight/2, 8, 8);
      }
    }
  // ------ Status Bar Area ----------------------------------------------------
  const statusY = screenInsetY + 2 + mainDisplayH;
  fill(C_ORANGE_STATUS_C);
  rect(screenInsetX + 2, statusY, screenInsetW - 4, statusBarH);
  
  // Status Bar Text - with character limit
  fill(C_TEXT_BEIGE_C); noStroke(); textSize(20); textAlign(LEFT, CENTER);
  
  // Build the complete status text
  let statusSuffix = "";
  if (soundLoaded) {
    if (isPlaying && sound && sound.isPlaying()) {
      let currentTime = sound ? Math.floor(sound.currentTime()) : 0;
      let duration = sound ? Math.floor(sound.duration()) : 0;
      statusSuffix = "-(" + currentTime + "s / " + duration + "s)";
    } else {
      statusSuffix = "-";
    }
  } else {
    statusSuffix = " - No File Loaded";
  }
  
  // Calculate how many characters we can use for the filename
  // Total limit: let's say 50 characters total for the whole status line
  let maxFilenameChars = 50 - statusSuffix.length;
  if (maxFilenameChars < 10) maxFilenameChars = 10; // Minimum filename length
  
  let displayStatusText = currentFileName;
  if (displayStatusText.length > maxFilenameChars) {
    displayStatusText = displayStatusText.substring(0, maxFilenameChars - 3) + "...";
  }
  
  displayStatusText += statusSuffix;
  
  text(displayStatusText, screenInsetX + 20, statusY + statusBarH / 2);
  // Status Badges - Real-time audio data
  const badgeY = statusY + statusBarH / 2;
  
  if (soundLoaded && sound && sound.isLoaded() && window.fftAnalyzer) {
    // Calculate bitrate approximation (in kbps)
    let bitrate = "? kbs";
    if (currentFile && currentFile.size && sound.duration()) {
      let fileSizeMB = currentFile.size / (1024 * 1024);
      let durationMinutes = sound.duration() / 60;
      // Approximate kbps: (file size in MB * 8192) / duration in minutes
      let approxKbps = Math.round((fileSizeMB * 8192) / durationMinutes);
      if (approxKbps > 1000) {
        bitrate = Math.round(approxKbps / 100) / 10 + " mbs";
      } else {
        bitrate = Math.round(approxKbps) + " kbs";
      }
    }
    
    // Get current frequency peak in kHz
    let spectrum = window.fftAnalyzer.analyze();
    let maxFreq = 0;
    let maxFreqIndex = 0;
    
    for (let i = 0; i < spectrum.length; i++) {
      if (spectrum[i] > maxFreq) {
        maxFreq = spectrum[i];
        maxFreqIndex = i;
      }
    }
    
    // Convert FFT bin index to frequency in kHz
    let sampleRate = 44100; // Default sample rate
    let nyquist = sampleRate / 2;
    let freqInHz = (maxFreqIndex / spectrum.length) * nyquist;
    let freqInKHz = (freqInHz / 1000).toFixed(1);
    
    // Update badges with live data
    drawBadge(winW - 180, badgeY, bitrate);
    drawBadge(winW - 75, badgeY, freqInKHz + " khz");
    
  } else {
    // Default badges when no audio is loaded
    drawBadge(winW - 180, badgeY, "? kbs");
    drawBadge(winW - 75, badgeY, "? khz");
  }

  // 4. CONTROL PANEL (BOTTOM) 
  const cpY = winH - controlPanelH;
  drawRetroContainer(0, cpY, winW, controlPanelH, false);
  
  // -- Controls Layout --
  const btnSize = 60;
  const btnY = cpY + (controlPanelH - btnSize) / 2;
  const spacing = 15;
  let curX = 25; 

  // Playback Buttons
  drawRetroButton(curX, btnY, btnSize, btnSize, 'prev'); 
  curX += btnSize + spacing;
  
  // Play/Pause Button
  drawRetroButton(curX, btnY, btnSize, btnSize, isPlaying ? 'pause' : 'play'); 
  curX += btnSize + spacing;
  
  // Stop Button
  drawRetroButton(curX, btnY, btnSize, btnSize, 'stop'); 
  curX += btnSize + spacing;
  
  drawRetroButton(curX, btnY, btnSize, btnSize, 'next'); 
  curX += btnSize + spacing * 2;

  // Slider Section
  const sliderW = 160;
  const sliderH = 30;
  const sliderY = btnY + (btnSize - sliderH) / 2;
  drawRetroSlider(curX, sliderY, sliderW, sliderH, volume); 
  curX += sliderW + spacing * 2;

  // Right-side Buttons
  drawRetroButton(curX, btnY, btnSize, btnSize, isMuted ? 'mute' : 'unmute'); 
  curX += btnSize + spacing;
  
  // Upload Button
  drawRetroButton(curX, btnY, btnSize, btnSize, 'upload');

  // Resize Grip 
  drawResizeGrip(winW - 4, winH - 4);

  pop(); 
}

// ========== INTERACTIVITY ==========

function mousePressed() {
  // Check all buttons for clicks
  
  // Prev Button (-5 seconds)
  if (hitTest(mouseX, mouseY, prevButtonRect)) {
    if (soundLoaded && sound && sound.isLoaded()) {
      let newTime = sound.currentTime() - 5;
      if (newTime < 0) newTime = 0;
      sound.jump(newTime);
      console.log("Jumped back 5 seconds to:", newTime);
    }
  }
  
  // Play/Pause Button
  if (hitTest(mouseX, mouseY, playButtonRect)) {
    togglePlayPause();
  }
  
  // Stop Button (pause and reset)
  if (hitTest(mouseX, mouseY, stopButtonRect)) {
    if (soundLoaded && sound) {
      sound.stop();
      isPlaying = false;
      console.log("Playback stopped and reset");
    }
    redraw();
  }
  
  // Next Button (+5 seconds)
  if (hitTest(mouseX, mouseY, nextButtonRect)) {
    if (soundLoaded && sound && sound.isLoaded() && sound.duration()) {
      let newTime = sound.currentTime() + 5;
      if (newTime > sound.duration()) newTime = sound.duration();
      sound.jump(newTime);
      console.log("Jumped forward 5 seconds to:", newTime);
    }
  }
  
  // Volume Slider
  if (hitTest(mouseX, mouseY, sliderRect)) {
    // Calculate volume based on slider position
    let relativeX = mouseX - sliderRect.x;
    volume = constrain(relativeX / sliderRect.w, 0, 1);
    if (soundLoaded && sound) {
      if (isMuted) {
        isMuted = false; // Unmute when adjusting volume
      }
      sound.setVolume(volume);
    }
    console.log("Volume set to: " + Math.round(volume * 100) + "%");
    redraw();
  }
  
  // Mute Button
  if (hitTest(mouseX, mouseY, muteButtonRect)) {
    toggleMute();
  }
  
  // Upload Button
  if (hitTest(mouseX, mouseY, uploadButtonRect)) {
    fileInput.elt.click();
  }
}

function mouseDragged() {
  // Update volume slider while dragging
  if (mouseX >= sliderRect.x && mouseX <= sliderRect.x + sliderRect.w &&
      mouseY >= sliderRect.y && mouseY <= sliderRect.y + sliderRect.h) {
    
    let relativeX = mouseX - sliderRect.x;
    volume = constrain(relativeX / sliderRect.w, 0, 1);
    
    if (soundLoaded && sound) {
      if (isMuted) {
        isMuted = false; // Unmute when adjusting volume
      }
      sound.setVolume(volume);
    }
    
    console.log("Volume: " + Math.round(volume * 100) + "%");
    redraw();
  }
}

function hitTest(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w &&
         y >= rect.y && y <= rect.y + rect.h;
}

function togglePlayPause() {
  if (soundLoaded && sound && sound.isLoaded()) {
    if (isPlaying) {
      sound.pause();
      console.log("Paused playback");
      isPlaying = false;
    } else {
      sound.play();
      console.log("Started playback");
      isPlaying = true;
    }
  } else if (fileUploaded) {
    console.log("Sound file still loading...");
  } else {
    console.log("No audio file loaded");
  }
  redraw();
}

function toggleMute() {
  if (soundLoaded && sound) {
    isMuted = !isMuted;
    if (isMuted) {
      sound.setVolume(0);
      console.log("Muted");
    } else {
      sound.setVolume(volume);
      console.log("Unmuted, volume: " + Math.round(volume * 100) + "%");
    }
    redraw();
  }
}

function drawHorizontalGradient(x, y, w, h, c1, c2) {
  noFill();
  for (let i = 0; i < w; i++) {
    stroke(lerpColor(c1, c2, i / w));
    line(x + i, y, x + i, y + h);
  }
}

// Fixed file handling function
function handleFile(file) {
  console.log("File event triggered:", file);
  
  if (file.type === 'image') {
    // This happens when the file input is cancelled
    console.log("File dialog cancelled");
    return;
  }
  
  // Check if file exists and has data
  if (file && file.file && file.file.size > 0) {
    console.log("Audio file selected:", file.file.name, "Type:", file.file.type, "Size:", file.file.size);
    
    // Update current file info
    currentFile = file.file;
    currentFileName = file.file.name.replace(/\.[^/.]+$/, ""); // Remove extension
    fileUploaded = true;
    
    // Stop any current playback
    if (sound && sound.isPlaying && sound.isPlaying()) {
      sound.stop();
      isPlaying = false;
    }
    
    // Check if p5.sound is available
    if (typeof loadSound === 'function') {
      console.log("Loading sound file...");
      
      // Create a URL for the file
      let fileURL = URL.createObjectURL(file.file);
      
      // Load the sound file from the URL
      sound = loadSound(
        fileURL, 
        function() {
          console.log("Sound loaded successfully!");
          soundLoaded = true;
          sound.setVolume(isMuted ? 0 : volume);
          redraw();
        },
        function(err) {
          console.log("Error loading sound:", err);
          soundLoaded = false;
          currentFileName = "C418 - Load Error";
          redraw();
        }
      );
      
      // Clean up the URL object after loading
      setTimeout(() => {
        URL.revokeObjectURL(fileURL);
      }, 1000);
      
    } else {
      console.log("p5.sound library not available");
      soundLoaded = false;
      currentFileName = "C418 - Audio Error";
    }
    
    redraw();
  } else {
    console.log("No file selected or file is empty");
    currentFileName = "C418";
    fileUploaded = false;
    soundLoaded = false;
    redraw();
  }
}

// ========== ICON FUNCTIONS ==========

function drawRetroButton(x, y, w, h, iconType) {
  push(); translate(x, y);
  noStroke(); fill(192); rect(0, 0, w, h);
  const t = 2;
  fill(255); rect(0, 0, w, t); rect(0, 0, t, h);
  fill(0); rect(0, h-t, w, t); rect(w-t, 0, t, h);
  fill(128); rect(t, h-2*t, w-2*t, t); rect(w-2*t, t, t, h-2*t);
  
  translate(w/2, h/2);
  fill(0); noStroke();
  const s = w * 0.4;
  


  // ========= THE ACTUAL ICONS HERE ============================================>
  switch(iconType) {
    case 'prev':
      triangle(-s/4, 0, 6, -s/2, 6, s/2); 
      rect(-s/4 -s/4, -s/2, s/4, s); 
      break;
    case 'play':
      triangle(-s/4, -s/2, s/2, 0, -s/4, s/2); 
      break;
    case 'pause':
      rect(-s/2, -s/2, s/3, s); 
      rect(s/6, -s/2, s/3, s); 
      break;
    case 'stop':
      rect(-s/2, -s/2, s, s); 
      break;
    case 'next':
      triangle(0, 0, -s/2, -s/2, -s/2, s/2); 
      rect(0, -s/2, s/4, s); 
      break;
    case 'mute':
      // Speaker body
      beginShape(); 
      vertex(-s/2, -s/4);
      vertex(-s/4, -s/4);
      vertex(s/4, -s/2);
      vertex(s/4, s/2);
      vertex(-s/4, s/4);
      vertex(-s/2, s/4);
      endShape(CLOSE);
      
      // Draw the X mark for Mute
      push();
      stroke(220, 65, 80); 
      strokeWeight(3);
      line(-s/15, -s/3, s/1.5, s/4); 
      line(-s/15, s/4, s/1.5, -s/3); 
      pop();
      
      break;
    case 'unmute':
      // Speaker body
      beginShape(); 
      vertex(-s/2, -s/4);
      vertex(-s/4, -s/4);
      vertex(s/4, -s/2);
      vertex(s/4, s/2);
      vertex(-s/4, s/4);
      vertex(-s/2, s/4);
      endShape(CLOSE);
      
      // Simple sound wave arcs
      noFill();
      stroke(0); 
      strokeWeight(2);
      arc(s/4, 0, s/2, s/2, -PI/4, PI/4);
      arc(s/4, 0, s, s, -PI/4, PI/4);
    
      break;
    case 'upload':
      noStroke(); 
      triangle(0, -s/2, -s/2, 0, s/2, 0); 
      rect(-s/6, 0, s/3, s/2); 
      rect(-s/2, s/2+4, s, s/4); 
      break;
    case 'none':
      break;
  }
  pop();
}

// MORE!!!!!!
function drawRetroContainer(x, y, w, h, thick) {
  push(); translate(x, y);
  noStroke(); fill(192); rect(0, 0, w, h);
  const t = thick ? 4 : 2; 
  fill(255); rect(0, 0, w, t/2); rect(0, 0, t/2, h);
  fill(225); rect(t/2, t/2, w-t, t/2); rect(t/2, t/2, t/2, h-t);
  fill(0); rect(0, h-t/2, w, t/2); rect(w-t/2, 0, t/2, h);
  fill(128); rect(t/2, h-t, w-t, t/2); rect(w-t, t/2, t/2, h-t);
  pop();
}

function drawRetroInset(x, y, w, h) {
  push(); translate(x, y);
  noStroke();
  const t = 2; 
  fill(64); rect(0, 0, w, t); rect(0, 0, t, h);
  fill(128); rect(t, t, w-2*t, t); rect(t, t, t, h-2*t);
  fill(255); rect(0, h-t, w, t); rect(w-t, 0, t, h);
  fill(225); rect(t, h-2*t, w-2*t, t); rect(w-2*t, t, t, h-2*t);
  pop();
}

function drawColoredButton(x, y, s, c) {
  drawRetroButton(x, y, s, s, 'none'); 
  fill(c); noStroke(); rect(x+3, y+3, s-6, s-6);
  stroke(0,50); line(x+3,y+3,x+s-3,y+3); line(x+3,y+3,x+3,y+s-3);
  stroke(255,150); line(x+3,y+s-3,x+s-3,y+s-3); line(x+s-3,y+3,x+s-3,y+s-3);
}

function drawRetroSlider(x, y, w, h, progress) {
  drawRetroInset(x, y, w, h);
  fill(192); noStroke(); rect(x+2, y+2, w-4, h-4);
  const fillW = (w-8) * progress;
  fill(221, 132, 22); rect(x+4, y+4, fillW, h-8);
  const thumbW = 30;
  const thumbX = x + 4 + fillW;
  drawRetroButton(thumbX, y-2, thumbW, h+4, 'none');
}

function drawBadge(cx, cy, txt) {
  rectMode(CENTER);
  noFill(); 
  stroke(200, 150, 100); 
  strokeWeight(2);
  
  // Calculate text width for dynamic badge size
  textSize(14);
  let textW = textWidth(txt);
  let badgeWidth = Math.max(90, textW + 20); // Minimum 90px, or text width + padding
  
  rect(cx, cy, badgeWidth, 30, 15);
  fill(200, 150, 100); 
  noStroke();
  textAlign(CENTER, CENTER);
  text(txt, cx, cy);
  rectMode(CORNER);
}

function drawVerticalGradient(x, y, w, h, c1, c2) {
  noFill();
  for (let i = 0; i < h; i++) {
    stroke(lerpColor(c1, c2, i / h));
    line(x, y + i, x + w, y + i);
  }
}

function drawResizeGrip(rightX, bottomY) {
  strokeWeight(1);
  for(let i=0; i<3; i++) {
    stroke(128); line(rightX - i*4, bottomY, rightX, bottomY - i*4);
    stroke(255); line(rightX - i*4 - 1, bottomY, rightX, bottomY - i*4 - 1);
  }
}
    
    // Draw connection lines between particles
    if (i > 0 && audioEnergy > 0.3) {
      let prevFreqBand = (i-1) % spectrum.length;
      let prevX = x + map(i-1, 0, particleCount, 0, w);
      let prevY = y + h/2 + sin(frameCount * 0.02 + i-1) * (h/4) * (spectrum[prevFreqBand]/255);
      
      stroke(hue, saturation, brightness, 100 * audioEnergy);
      strokeWeight(1);
      line(prevX, prevY, particleX, particleY);
    }
  
 