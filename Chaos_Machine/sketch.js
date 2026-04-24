// i created an interactive photobooth where each photo becomes more distorted the longer you wait and the more you move. the final output is a photostrip that shows a gradual breakdown of the image into something chaotic and unfamiliar. 
// it is a system that captures and mutates live webcam input into four evolving visual states of increasing distortion. the interaction through time and movement shapes the final photostrip, turning the user into a produced digital artifact. 

let video;

let button;
let resetButton;
let saveButton;

let snapshots = []; // stores the image that the user has taken
let maxPhotos = 4; // sets a limit to the amount of photos that one can take 

// visual buffers: one for the live camera effect, the other for the final photostrip
let stripGraphic;
let frameGraphic;

// photo stages: the names shown for each of the 4 captures.
let shotLabels = [
  "01 / NORMAL",
  "02 / PIXEL",
  "03 / COLOR",
  "04 / HUH?",
];

let shotHints = [
  "Hold still. Let the machine learn your outline.",
  "Move sideways. Smear your body across the frame.",
  "Use the mouse like a spotlight to bend the colours.",
  "Push the chaos. The final frame collapses into a portal.",
]; // basically label and control the text shown under the webcam

let boxX = 23;
let boxY = 96;
let boxW = 184;
let boxH = 118;
let boxGap = 138; 
// controls the position and size of each photobox in the strip 

let lastPhotoTime = 0; // records when the last capture happened
let previewSeed = 0; // adds variation to the preview animation -> able to give the waiting longer = stronger effect feeling
let controlsY = 726;
let controlsX = 70;
let controlsGap = 150;
let stripDisplayX = 0;
let stripDisplayY = 48;

function setup() {
  // setup: build the canvas, connect the webcam, and create the buttons
  createCanvas(1200, 780);
  pixelDensity(1); // predicitable pixelation effects 
  textFont("Courier New"); // retro aesthetic

  video = createCapture(VIDEO, { flipped: true }); // mirrored live camera
  video.size(640, 480);
  video.hide();

  stripGraphic = createGraphics(230, 690); // matches webcam size
  frameGraphic = createGraphics(640, 480); // gives off printed photobooth strip with narrow ratio
  stripDisplayX = 875 + (width - 875 - 25 - stripGraphic.width) / 2;

  button = createButton("Capture");
  button.position(controlsX, controlsY);
  button.mousePressed(takePhoto);
  styleButton(button, "#ff5c8a", "#2a0d17"); // applies consistent button styling

  resetButton = createButton("Reset");
  resetButton.position(controlsX + controlsGap, controlsY);
  resetButton.mousePressed(resetPhotos);
  styleButton(resetButton, "#70f0ff", "#071f24");

  saveButton = createButton("Save Photo");
  saveButton.position(controlsX + controlsGap * 2, controlsY);
  saveButton.mousePressed(saveStrip);
  styleButton(saveButton, "#fff07a", "#272307");
// basically powers the interaction for the audience to use the photobooth
  lastPhotoTime = millis();
}

function draw() {
  // main loop: redraw the whole experience every frame so the effects feel active and interactive
  drawBackdrop();

  let liveFrame = generateFilteredFrame(snapshots.length, false);
  image(liveFrame, 60, 110, 640, 480);

  drawFrameChrome();
  drawEnergyMeter();

  updateStripGraphic();
  image(stripGraphic, stripDisplayX, stripDisplayY);

  drawInstructions();
}

function drawBackdrop() {
  // background: creates the dark atmosphere and floating particles
  for (let y = 0; y < height; y++) {
    let mix = map(y, 0, height, 0, 1);
    let c = lerpColor(color("#18051f"), color("#04131f"), mix);
    stroke(c);
    line(0, y, width, y);
  } // draws a vertical colour gradient line by line, learnt when exploring tweets

  noStroke();
  fill(255, 20);
  for (let i = 0; i < 24; i++) {
    let px = (frameCount * 2 + i * 91) % width;
    let py = (sin(frameCount * 0.01 + i) * 120 + i * 31) % height;
    circle(px, py, 3 + (i % 4));
  } // animates small floating particles, adds ambient energy rather than just a flat background

  fill(255, 18);
  textSize(84);
  textAlign(LEFT, BASELINE);
  text("CHAOS", 52, 78);
  fill(255, 70);
  text("MACHINE", 288, 78);
  // palces the title
}

function drawFrameChrome() {
  // camera frame: draws the webcam border and the information boxes below it
  noFill();
  stroke(255, 220);
  strokeWeight(2);
  rect(60, 110, 640, 480, 18);

  stroke(255, 80);
  rect(48, 98, 664, 504, 28);
  strokeWeight(1);
  // draws two rounded borders around the webcam 

  let currentIndex = min(snapshots.length, maxPhotos - 1); // chooses which label to show based on the number of photos taken, text progresses through the 4 stages
  noStroke();
  fill(255, 18);
  rect(60, 606, 118, 42, 12);
  rect(188, 606, 248, 42, 12);
  rect(446, 606, 254, 42, 12);

  fill(255);
  textSize(16);
  textAlign(LEFT, BASELINE);
  text(shotLabels[currentIndex], 74, 632); // displays the current stage name and interaction hint

  fill(255, 180);
  textSize(11);
  text(shotHints[currentIndex], 200, 612, 222); // displays the current stage name and interaction hint

  fill("#70f0ff");
  textSize(11);
  text("Move mouse left / right", 460, 622);
  fill("#ff7bd5");
  text("Move mouse up / down", 460, 640); 
  // explains mouse interaction to user to encourage performance
}

function drawEnergyMeter() { // shows chaos building over time 
  // chaos meter: the longer the user waits, the stronger the effect becomes
  let elapsed = millis() - lastPhotoTime;
  let strength = constrain(map(elapsed, 0, 7000, 0, 1), 0, 1);

  noStroke();
  fill(255, 35);
  rect(735, 142, 120, 430, 24);

  fill(255);
  textSize(13);
  text("CHAOS LEVEL", 770, 132);

  for (let i = 0; i < 24; i++) {
    let y = 540 - i * 16;
    let active = i / 23 < strength; // lights up bars depending on chaos strength
    fill(active ? lerpColor(color("#70f0ff"), color("#ff5c8a"), i / 23) : color(255, 20));
    rect(762, y, 66, 11, 4);
  }

  fill(255, 18);
  rect(720, 592, 150, 52, 16);

  fill(255, 160);
  textSize(11);
  textAlign(CENTER, BASELINE);
  text("The longer you wait,", 795, 606);
  text("the stranger it'll get.", 795, 624);
  textAlign(LEFT, BASELINE);
}

function drawInstructions() {
  // audience prompt: the instruction box that tells people how to interact.
  let panelX = 60;
  let panelY = 704;
  let panelW = 790;
  let panelH = 48;
  let promptText =
    snapshots.length < maxPhotos
      ? "Audience prompt: perform for the screen, move the mouse to disturb the image, then press Capture Mutation."
      : "Artifact complete. Save it, or reset and produce a new identity collapse.";

  fill(255, 18);
  noStroke();
  rect(panelX, panelY - 40, panelW, panelH, 10);

  fill(255, 230);
  textSize(12);
  text(promptText, panelX + 14, panelY - 28, panelW - 28, panelH - 10);
}

function updateStripGraphic() {
  // builds the photostrip: rebuild the strip every frame so previews and saved photos always match.
  stripGraphic.clear();

  for (let y = 0; y < stripGraphic.height; y++) {
    let mix = map(y, 0, stripGraphic.height, 0, 1);
    let c = lerpColor(color("#fff9e7"), color("#ffd6ee"), mix);
    stripGraphic.stroke(c);
    stripGraphic.line(0, y, stripGraphic.width, y);
  }

  stripGraphic.noStroke();
  stripGraphic.fill(25);
  stripGraphic.rect(0, 0, stripGraphic.width, stripGraphic.height, 24);
  stripGraphic.fill(255, 246);
  stripGraphic.rect(8, 8, stripGraphic.width - 16, stripGraphic.height - 16, 20); // creates the white rounded printed-strip look 

  stripGraphic.fill(15);
  stripGraphic.textAlign(CENTER, BASELINE);
  stripGraphic.textSize(20);
  stripGraphic.text("PHOTOSTRIP", stripGraphic.width / 2, 40);
  stripGraphic.textSize(11);
  stripGraphic.text("for the lols", stripGraphic.width / 2, 58);

  for (let i = 0; i < maxPhotos; i++) {
    let y = boxY + i * boxGap;

    stripGraphic.noStroke();
    stripGraphic.fill(20);
    stripGraphic.rect(boxX - 6, y - 6, boxW + 12, boxH + 12, 8);

    if (i < snapshots.length) {
      // if a photo was already taken, it will be shown here
      stripGraphic.image(snapshots[i], boxX, y, boxW, boxH);
    } else if (i === snapshots.length && snapshots.length < maxPhotos) {
      // else, show a live preview of the next effect.
      let preview = generateFilteredFrame(i, true);
      stripGraphic.tint(255, 180);
      stripGraphic.image(preview, boxX, y, boxW, boxH);
      stripGraphic.noTint();
      stripGraphic.noFill();
      stripGraphic.stroke(255, 90);
      stripGraphic.rect(boxX, y, boxW, boxH);
    } else {
      stripGraphic.noFill(); 
      stripGraphic.stroke(0, 70);
      stripGraphic.rect(boxX, y, boxW, boxH);
    } // empty future boxes
  }

  stripGraphic.fill(20);
  stripGraphic.textAlign(CENTER, BASELINE);
  stripGraphic.textSize(10);
  stripGraphic.text("ok lol", stripGraphic.width / 2, 664);
}

function takePhoto() {
  if (snapshots.length < maxPhotos) {
    // capture: freeze the current live effect and store it in the strip.
    let img = generateFilteredFrame(snapshots.length, false);
    snapshots.push(img.get());
    lastPhotoTime = millis(); // resets the chaos timer`
    previewSeed = random(1000);
  }
}

function resetPhotos() {
  // reset: clears the strip and restarts the timer
  snapshots = [];
  lastPhotoTime = millis();
  previewSeed = random(1000);
}

function saveStrip() {
  // save: exports only the photostrip, not the full screen
  updateStripGraphic();
  stripGraphic.save("photostrip.png");
}

function generateFilteredFrame(filterIndex, isMiniPreview) { // decides which visual mode to use
  // image processing: take the webcam image and transforms it based on the current photo stage
  frameGraphic.clear();
  frameGraphic.noStroke();

  video.loadPixels();

  if (!video.pixels.length) {
    frameGraphic.background(0);
    return frameGraphic;
  }

  let elapsed = millis() - lastPhotoTime;
  let strength = constrain(map(elapsed, 0, 7000, 0, 1), 0, 1);
  let warpX = constrain(map(mouseX, 60, 700, 0, 1), 0, 1);
  let warpY = constrain(map(mouseY, 110, 590, 0, 1), 0, 1);
  let t = frameCount * 0.02 + previewSeed;

  let pixelSize = isMiniPreview ? 10 : 8;

  // Each photo uses a different visual effect
  if (filterIndex === 0) {
    renderNormal(frameGraphic, pixelSize, strength, warpX, warpY, t);
  } else if (filterIndex === 1) {
    renderPixel(frameGraphic, pixelSize, strength, warpX, warpY, t);
  } else if (filterIndex === 2) {
    renderColor(frameGraphic, pixelSize, strength, warpX, warpY, t);
  } else {
    renderHuh(frameGraphic, pixelSize, strength, warpX, warpY, t);
  }

  overlayFrameGraphics(frameGraphic, filterIndex, strength, warpX, warpY, t);

  return frameGraphic;
}

function renderNormal(pg, pixelSize, strength, warpX, warpY, t) {
  // effect 1: soft glowing portrait with slight wave distortion
  let pulse = 1 + strength * 0.8 + warpY * 0.4; // makes the blocks larger and more active as chaos and mouse movement increase

  for (let x = 0; x < 640; x += pixelSize) {
    for (let y = 0; y < 480; y += pixelSize) {
      let sx = constrain(int(x + sin(y * 0.03 + t * 2) * 10 * warpX), 0, video.width - 1); // webcam pixels with a slight wave distortion
      let sy = constrain(int(y), 0, video.height - 1);
      let index = (sx + sy * video.width) * 4;
      let r = video.pixels[index];
      let g = video.pixels[index + 1];
      let b = video.pixels[index + 2];
      let glow = sin((x + y) * 0.02 + t * 6) * 35 * pulse; // adds animated brightness variation

      pg.fill(
        constrain(r + glow * 0.8, 0, 255),
        constrain(g + 10 + glow * 0.2, 0, 255),
        constrain(b + 40 + glow, 0, 255)
      );
      pg.rect(x, y, pixelSize + pulse, pixelSize + pulse);
    }
  }
}

function renderPixel(pg, pixelSize, strength, warpX, warpY, t) {
  // effect 2: dragged, smeared image that feels like motion blur.
  let smear = int(60 + strength * 220 + warpX * 120); // controls how far the image gets stretched horizontally

  for (let x = 0; x < 640; x += pixelSize) {
    for (let y = 0; y < 480; y += pixelSize) {
      let dx = sin(y * 0.04 + t * 3) * smear; // offsets pixel sampling in a wavy horizontal smear
      let sx = constrain(int(x + dx), 0, video.width - 1);
      let sy = constrain(int(y + cos(x * 0.02 + t) * 18 * warpY), 0, video.height - 1);
      let index = (sx + sy * video.width) * 4;
      let r = video.pixels[index];
      let g = video.pixels[index + 1];
      let b = video.pixels[index + 2];

      pg.fill(constrain(r + strength * 80, 0, 255), g * 0.7, constrain(b + 60, 0, 255), 230);
      pg.rect(x, y, pixelSize + strength * 6, pixelSize); // draws stretched rectangles instead of exact pixels
    }
  }
}

function renderColor(pg, pixelSize, strength, warpX, warpY, t) {
  // effect 3: colour-heavy mode that becomes more posterized over time.
  let cx = map(mouseX, 60, 700, 120, 520, true);
  let cy = map(mouseY, 110, 590, 90, 390, true);
  // sets a mouse-controlled center point

  for (let x = 0; x < 640; x += pixelSize) {
    for (let y = 0; y < 480; y += pixelSize) {
      let sx = constrain(int(x + sin(t + y * 0.03) * 12), 0, video.width - 1);
      let sy = constrain(int(y + cos(t + x * 0.02) * 12), 0, video.height - 1);
      let index = (sx + sy * video.width) * 4;
      let r = video.pixels[index];
      let g = video.pixels[index + 1];
      let b = video.pixels[index + 2];
      let d = dist(x, y, cx, cy);
      let pulse = map(sin(t * 5 - d * 0.05), -1, 1, 0.4, 1.3); // creates waves of color change based on distance from the mouse controlled center

      let c = color(
        constrain(r * (0.5 + strength) + d * 0.03, 0, 255),
        constrain(g * pulse * 1.2, 0, 255),
        constrain(255 - b * 0.4 + warpX * 120, 0, 255)
      );

      if (strength > 0.45) {
        c = replace8bit(c);
      }

      if (strength > 0.8) {
        c = replace4bit(c);
      } // makes the image more posterizedl. and digitally broken over time 

      pg.fill(c);
      pg.rect(x, y, pixelSize, pixelSize);
    }
  }
}

function renderHuh(pg, pixelSize, strength, warpX, warpY, t) {
  // effect 4: vortex effect that eventually inverts and breaks the image apart.
  let cx = 320;
  let cy = 240; // sets the center of the portal in the middle of the frame
  let portal = 0.002 + strength * 0.015 + warpX * 0.01;

  for (let x = 0; x < 640; x += pixelSize) {
    for (let y = 0; y < 480; y += pixelSize) {
      let dx = x - cx;
      let dy = y - cy;
      let angle = atan2(dy, dx);
      let radius = sqrt(dx * dx + dy * dy);
      let swirl = angle + radius * portal + t * (0.3 + warpY); // creates spiral/ portal effect

      let sx = constrain(int(cx + cos(swirl) * radius), 0, video.width - 1);
      let sy = constrain(int(cy + sin(swirl) * radius), 0, video.height - 1);
      let index = (sx + sy * video.width) * 4;
      let r = video.pixels[index];
      let g = video.pixels[index + 1];
      let b = video.pixels[index + 2];

      if (strength > 0.55) {
        r = 255 - r;
        g = 255 - g;
        b = 255 - b; // inverts color when chaos becomes high enough
      }

      if (strength > 0.82) {
        let mapped = replace4bit(color(r, g, b));
        r = red(mapped);
        g = green(mapped);
        b = blue(mapped); // at very high chaos, becomes 16-colour palette
      }

      pg.fill(r, g, b);
      pg.rect(x, y, pixelSize + strength * 8, pixelSize + strength * 8);
    }
  }
}

function overlayFrameGraphics(pg, filterIndex, strength, warpX, warpY, t) {
  // overlay layer: adding tweets over to make each mode feel more animated.
  pg.push();
  pg.noFill();

  if (filterIndex === 0) {
    pg.stroke(255, 70);
    for (let i = 0; i < 6; i++) {
      let rx = 320 + sin(t * 2 + i) * 140 * warpX;
      let ry = 240 + cos(t * 2 + i * 1.2) * 80 * warpY;
      pg.circle(rx, ry, 120 + i * 30 + sin(t * 4 + i) * 20); // circular rings around the portrait
    }
  } else if (filterIndex === 1) {
    pg.stroke("#70f0ff");
    for (let i = 0; i < 18; i++) {
      let y = i * 28 + sin(t * 6 + i) * 12;
      pg.line(0, y, 640, y + strength * 45); // slanted horizontal lines
    }
  } else if (filterIndex === 2) {
    pg.stroke("#fff07a");
    for (let i = 0; i < 30; i++) {
      let px = noise(i * 0.2, t * 0.4) * 640;
      let py = noise(i * 0.2, t * 0.6 + 20) * 480;
      pg.circle(px, py, 10 + strength * 50); // floating glowing cirlces
    }
  } else {
    pg.stroke("#ff5c8a");
    pg.translate(320, 240);
    for (let i = 0; i < 16; i++) {
      pg.rotate(0.18 + strength * 0.04);
      pg.rect(-40 - i * 8, -40 - i * 8, 80 + i * 16, 80 + i * 16, 10); // rotating rectangles around the center
    }
  }

  pg.pop();
}

function replace8bit(c) {
  // colour reduction: limits the colour range for a retro digital look
  let r = int(red(c) / (255 / 8)) * (255 / 8);
  let g = int(green(c) / (255 / 8)) * (255 / 8);
  let b = int(blue(c) / (255 / 4)) * (255 / 4);
  return color(r, g, b);
}

function replace4bit(c) {
  // palette mapping: forces colours into a 16-colour palette
  let colors = [
    color("#000000"),
    color("#555555"),
    color("#0000AA"),
    color("#5555FF"),
    color("#00AA00"),
    color("#55FF55"),
    color("#00AAAA"),
    color("#55FFFF"),
    color("#AA0000"),
    color("#FF5555"),
    color("#AA00AA"),
    color("#FF55FF"),
    color("#AA5500"),
    color("#FFFF55"),
    color("#AAAAAA"),
    color("#FFFFFF"),
  ];

  let smallestDist = null;
  let smallestIndex = 0;

  for (let i = 0; i < colors.length; i++) {
    let d =
      pow(0.3 * (red(c) - red(colors[i])), 2) +
      pow(0.59 * (green(c) - green(colors[i])), 2) +
      pow(0.11 * (blue(c) - blue(colors[i])), 2); 
      //finds the closest palette color to the current color. makes the image look extremely reduced

    if (smallestDist === null || d < smallestDist) {
      smallestDist = d;
      smallestIndex = i;
    }
  }

  return colors[smallestIndex];
}

function styleButton(el, bg, fg) {
  // button styling: makes all the buttons match visually
  el.style("font-family", "Courier New"); // system fonts to reduce data loaded
  el.style("font-size", "14px");
  el.style("padding", "12px 16px");
  el.style("border-radius", "999px");
  el.style("border", "1px solid rgba(255,255,255,0.4)");
  el.style("background", bg);
  el.style("color", fg);
  el.style("cursor", "pointer");
  el.style("box-shadow", "0 8px 20px rgba(0,0,0,0.25)");
}

function keyPressed() {
  // keyboard shortcuts: Space captures, R resets, and S saves
  if (key === " ") {
    takePhoto();
  } else if (key === "r" || key === "R") {
    resetPhotos();
  } else if (key === "s" || key === "S") {
    saveStrip();
  }
}
