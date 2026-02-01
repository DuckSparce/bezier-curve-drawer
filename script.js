const axesWidth = 2;
const axesMargin = 10;
const cellSize = 20;

// zoom scale
const minScale = 0.1;
const maxScale = 100;
let scale = 1;

// dragging functionality
let isDragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
let offsetX = 0;
let offsetY = 0;

let controlPoints = [];
let selectedPointIndex = -1;
let editingPointIndex = -1;

const pointRadius = 8;
const selectedPointRadius = 12;
const pointLocationError = 5;
const lineWidth = 5;

function getGridUnit() {
  // logarithmic ranges for consistent grid appearance
  if (scale < 0.2) return 30;
  if (scale < 0.5) return 10;
  if (scale < 1) return 5;
  if (scale < 2) return 2;
  if (scale < 5) return 1;
  if (scale < 10) return 0.5;
  if (scale < 20) return 0.3;
  if (scale < 50) return 0.1;
  if (scale < 100) return 0.05;
  return 0.02;
}

function getGridPixelSize() {
  return cellSize * scale;
}

function setupZoom() {
  const canvas = document.getElementById("canvas");
  canvas.addEventListener("wheel", function(event) {
    event.preventDefault();

    if (event.deltaY < 0) {
      // Zoom in
      scale *= 1.1;
    } else {
      // Zoom out
      scale /= 1.1;
    }

    scale = Math.max(minScale, Math.min(maxScale, scale));

    redrawCanvas();
  });
}

function setupDrag() {
  const canvas = document.getElementById("canvas");

  canvas.addEventListener("mousedown", function (event) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    // Check if we're clicking on a control point
    const pxPerCoord = cellSize * scale;
    const centerX = canvas.width / 2 + offsetX;
    const centerY = canvas.height / 2 + offsetY;

    selectedPointIndex = -1;
    for (let i = 0; i < controlPoints.length; i++) {
      const point = controlPoints[i];
      const screenX = centerX + point.x * pxPerCoord - pointLocationError;
      const screenY = centerY - point.y * pxPerCoord;

      const distance = Math.sqrt(
        Math.pow(mouseX - screenX, 2) + Math.pow(mouseY - screenY, 2)
      );

      if (distance <= pointRadius * 2) {
        selectedPointIndex = i;
        break;
      }
    }

    if (selectedPointIndex === -1) {
      isDragging = true;
      lastMouseX = event.clientX;
      lastMouseY = event.clientY;
      canvas.style.cursor = "move";
    } else {
      canvas.style.cursor = "grabbing";
    }
  });

  canvas.addEventListener("mousemove", function (event) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left + pointLocationError;
    const mouseY = event.clientY - rect.top;

    if (selectedPointIndex !== -1) {
      const pxPerCoord = cellSize * scale;
      const centerX = canvas.width / 2 + offsetX;
      const centerY = canvas.height / 2 + offsetY;

      controlPoints[selectedPointIndex].x = (mouseX - centerX) / pxPerCoord;
      controlPoints[selectedPointIndex].y = (centerY - mouseY) / pxPerCoord;

      updatePointsList();
      redrawCanvas();
      return;
    }

    if (!isDragging) return;

    const dx = event.clientX - lastMouseX;
    const dy = event.clientY - lastMouseY;

    offsetX += dx;
    offsetY += dy;

    lastMouseX = event.clientX;
    lastMouseY = event.clientY;

    redrawCanvas();
  });

  function finishDragging() {
    isDragging = false;
    selectedPointIndex = -1;
    canvas.style.cursor = "";
    redrawCanvas();
  }

  canvas.addEventListener("mouseup", finishDragging);

  canvas.addEventListener("mouseleave", finishDragging);
}

// Add validation function to check if coordinates are within range
function validateCoordinates(x, y) {
  const min = -1000;
  const max = 1000;
  
  if (x < min || x > max || y < min || y > max) {
    return false;
  }
  return true;
}

function addControlPoint(x, y) {
  // Validate coordinates before adding the point
  if (!validateCoordinates(x, y)) {
    alert(`Coordinates must be within the range of -1000 to 1000`);
    return false;
  }
  
  controlPoints.push({ x, y });
  updatePointsList();
  return true;
}

function removeControlPoint(index) {
  if (index >= 0 && index < controlPoints.length) {
    controlPoints.splice(index, 1);
    updatePointsList();
  }
}

function clearAllPoints() {
  controlPoints = [];
  updatePointsList();
  redrawCanvas();
}

function updatePointsList() {
  const listContainer = document.getElementById("control-points-list");
  if (!listContainer) return;

  listContainer.innerHTML = "";

  controlPoints.forEach((point, index) => {
    const pointItem = document.createElement("div");
    pointItem.className = "point-item";
    pointItem.setAttribute("draggable", "true");
    pointItem.setAttribute("data-index", index);

    // event listeners for drag and drop
    pointItem.addEventListener("dragstart", handleDragStart);
    pointItem.addEventListener("dragover", handleDragOver);
    pointItem.addEventListener("dragenter", handleDragEnter);
    pointItem.addEventListener("dragleave", handleDragLeave);
    pointItem.addEventListener("drop", handleDrop);
    pointItem.addEventListener("dragend", handleDragEnd);

    if (editingPointIndex === index) {
      pointItem.innerHTML = `
        <div class="point-edit-container">
          <div class="point-edit-header">
            <div class="point-handle">↕</div>
            <div style="font-weight: bold;">Point ${index + 1}</div>
          </div>
          
          <div class="point-edit-form">
            <div class="point-edit-row">
              <label for="edit-x-${index}" class="point-edit-label">X:</label>
              <input type="number" step="0.01" class="inline-edit-input" id="edit-x-${index}" 
                  value="${point.x.toFixed(2)}">
            </div>
            
            <div class="point-edit-row">
              <label for="edit-y-${index}" class="point-edit-label">Y:</label>
              <input type="number" step="0.01" class="inline-edit-input" id="edit-y-${index}" 
                  value="${point.y.toFixed(2)}">
            </div>
          </div>
          
          <div class="point-edit-actions">
            <button onclick="saveEditedPoint(${index})">Save</button>
            <button onclick="cancelInlineEdit()" style="background-color:var(--danger-color);">Cancel</button>
          </div>
        </div>
      `;
    } else {
      pointItem.innerHTML = `
        <div class="point-display-container">
          <div class="point-handle">↕</div>
          <span style="flex-grow: 1;">Point ${index + 1}: (${point.x.toFixed(2)}, ${point.y.toFixed(2)})</span>
          <div class="point-action-buttons">
            <button onclick="editControlPoint(${index})">Edit</button>
            <button onclick="removeControlPoint(${index})" style="background-color:var(--danger-color);">Remove</button>
          </div>
        </div>
      `;
    }

    listContainer.appendChild(pointItem);
    redrawCanvas();
  });
}

function editControlPoint(index) {
  if (index >= 0 && index < controlPoints.length) {
    editingPointIndex = index;
    updatePointsList();
    setTimeout(() => {
      const xInput = document.getElementById(`edit-x-${index}`);
      if (xInput) xInput.focus();
    }, 50);
  }
}

// Function to save edited point coordinates
function saveEditedPoint(index) {
  if (index >= 0 && index < controlPoints.length) {
    const xInput = document.getElementById(`edit-x-${index}`);
    const yInput = document.getElementById(`edit-y-${index}`);

    if (xInput && yInput) {
      const x = parseFloat(xInput.value);
      const y = parseFloat(yInput.value);

      if (isNaN(x) || isNaN(y)) {
        alert("Please enter valid numeric coordinates");
        return;
      }
      
      // Validate coordinates are within range
      if (!validateCoordinates(x, y)) {
        alert(`Coordinates must be within the range of -1000 to 1000`);
        return;
      }

      controlPoints[index].x = x;
      controlPoints[index].y = y;
      editingPointIndex = -1;

      updatePointsList();
    }
  }
}

function cancelInlineEdit() {
  editingPointIndex = -1;
  updatePointsList();
}

function redrawCanvas() {
  const c = document.getElementById("canvas");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  drawGrid();
  drawAxes();
  drawControlPointsAndLines();
  drawBezierCurve();
}

function drawControlPointsAndLines() {
  if (controlPoints.length === 0) return;

  const c = document.getElementById("canvas");
  const ctx = c.getContext("2d");

  const pxPerCoord = cellSize * scale;
  const centerX = c.width / 2 + offsetX;
  const centerY = c.height / 2 + offsetY;

  // lines connecting control points
  ctx.beginPath();
  ctx.strokeStyle = "#888888";
  ctx.lineWidth = lineWidth / 2;
  ctx.setLineDash([lineWidth * 2, lineWidth * 2]);

  const firstPoint = controlPoints[0];
  const firstScreenX = centerX + firstPoint.x * pxPerCoord;
  const firstScreenY = centerY - firstPoint.y * pxPerCoord;

  ctx.moveTo(firstScreenX, firstScreenY);

  for (let i = 1; i < controlPoints.length; i++) {
    const point = controlPoints[i];
    const screenX = centerX + point.x * pxPerCoord;
    const screenY = centerY - point.y * pxPerCoord;
    ctx.lineTo(screenX, screenY);
  }

  ctx.stroke();
  ctx.setLineDash([]);

  // control points
  controlPoints.forEach((point, index) => {
    const screenX = centerX + point.x * pxPerCoord;
    const screenY = centerY - point.y * pxPerCoord;

    ctx.beginPath();
    ctx.fillStyle = index === selectedPointIndex ? "#006969":"#28aba0";
    ctx.arc(
      screenX,
      screenY,
      index === selectedPointIndex ? selectedPointRadius : pointRadius,
      0,
      2 * Math.PI
    );
    ctx.fill();

    // Draw point index
    ctx.fillStyle = "black";
    ctx.font = "12px Arial";
    ctx.fillText((index + 1).toString(), screenX + 8, screenY - 8);
  });
}

// Modify the drawBezierCurve function to respect the range checkbox
function drawBezierCurve() {
  const c = document.getElementById("canvas");
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);

  drawGrid();
  drawAxes();
  drawControlPointsAndLines();

  if (controlPoints.length < 2) {
    updateCurvePointsList([]);
    return;
  }

  const steps = parseInt(document.getElementById("steps-input").value);
  const useMatrixMethod = document.getElementById("matrixMethodCheckbox").checked;
  const useRangeOnly = document.getElementById("rangeOnlyCheckbox").checked;

  // Get t-parameter subinterval values
  let t1 = parseFloat(document.getElementById("t1").value);
  let t2 = parseFloat(document.getElementById("t2").value);

  if (t1 < 0 || t1 > t2) {
    document.getElementById("t1").value = 0;
    t1 = 0;
  }

  if (t2 > 1 || t2 < t1) {
    document.getElementById("t2").value = 1;
    t2 = 1;
  }

  // If not using range only, override t1 and t2 to full range
  // but still collect points in the specified range for the table
  const drawT1 = useRangeOnly ? t1 : 0;
  const drawT2 = useRangeOnly ? t2 : 1;

  // Begin drawing the curve
  ctx.beginPath();
  ctx.strokeStyle = "#ff6b6b";
  ctx.lineWidth = lineWidth;

  const pxPerCoord = cellSize * scale;
  const centerX = c.width / 2 + offsetX;
  const centerY = c.height / 2 + offsetY;

  let firstPoint = true;
  let curvePoints = []; // Store calculated curve points (only the ones in the t1-t2 range)
  
  for (let i = 0; i <= steps; i++) {
    // Calculate t based on the drawing range (could be full range or partial)
    const t = drawT1 + (i / steps) * (drawT2 - drawT1);

    let point;
    if (useMatrixMethod) {
      point = calculateBezierPointMatrix(t);
    } else {
      point = calculateBezierPoint(t);
    }
    
    // For the points list, only store points in the specified range
    if (t >= t1 && t <= t2) {
      curvePoints.push({
        t: t,
        x: point.x,
        y: point.y
      });
    }

    const screenX = centerX + point.x * pxPerCoord;
    const screenY = centerY - point.y * pxPerCoord;

    if (firstPoint) {
      ctx.moveTo(screenX, screenY);
      firstPoint = false;
    } else {
      ctx.lineTo(screenX, screenY);
    }
  }

  ctx.stroke();
  
  // Update the curve points list
  updateCurvePointsList(curvePoints);
}

function updateCurvePointsList(points) {
  const listContainer = document.getElementById("curve-points-list");
  if (!listContainer) return;

  if (points.length === 0) {
    listContainer.innerHTML = `<p class="empty-message">Add control points to generate curve points.</p>`;
    return;
  }

  let html = '';
  
  html += '<div class="curve-points-table">';
  html += '<div class="table-header"><span>t</span><span>x</span><span>y</span></div>';
  
  // Create a scrollable container for the points
  html += '<div class="table-body">';
  
  // Show all points
  points.forEach((point) => {
    html += `<div class="table-row">
      <span>${point.t.toFixed(3)}</span>
      <span>${point.x.toFixed(3)}</span>
      <span>${point.y.toFixed(3)}</span>
    </div>`;
  });
  
  html += '</div>'; // End table-body
  html += '</div>'; // End curve-points-table
  
  listContainer.innerHTML = html;
}

function binomial(n, k) {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  
  let result = 1;
  for (let i = 1; i <= k; i++) {
    result *= (n - (k - i));
    result /= i;
  }
  return result;
}

// Calculate Bernstein basis polynomial
function bernstein(n, i, t) {
  return binomial(n, i) * Math.pow(t, i) * Math.pow(1 - t, n - i);
}

// Calculate Bezier point using Bernstein polynomials
function calculateBezierPoint(t) {
  if (controlPoints.length === 1) {
    return { x: controlPoints[0].x, y: controlPoints[0].y };
  }
  
  const n = controlPoints.length - 1; // Degree of the curve
  let x = 0;
  let y = 0;
  
  // Bernstein polynomial formula
  for (let i = 0; i <= n; i++) {
    const basis = bernstein(n, i, t);
    x += controlPoints[i].x * basis;
    y += controlPoints[i].y * basis;
  }
  
  return { x, y };
}

// coefficient matrix for matrix method
function getBezierMatrix(n) {
  const matrix = Array(n + 1).fill().map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= i; j++) {
      matrix[j][n - i] = Math.pow(-1, i - j) * binomial(n, i) * binomial(i, j);
    }
  }
  
  return matrix;
}

function multiplyVectorMatrix(vector, matrix) {
  const result = Array(matrix[0].length).fill(0);
  
  for (let j = 0; j < matrix[0].length; j++) {
    for (let i = 0; i < vector.length; i++) {
      result[j] += vector[i] * matrix[i][j];
    }
  }
  
  return result;
}

function multiplyVectorPoints(vector, points) {
  let x = 0, y = 0;
  
  for (let i = 0; i < vector.length; i++) {
    x += vector[i] * points[i].x;
    y += vector[i] * points[i].y;
  }
  
  return { x, y };
}

// Calculate Bezier point using the matrix method
function calculateBezierPointMatrix(t) {
  if (controlPoints.length === 1) {
    return { x: controlPoints[0].x, y: controlPoints[0].y };
  }
  
  const n = controlPoints.length - 1;
  
  // Create the parameter vector [t^n, t^(n-1), ..., t, 1]
  const paramVector = Array(n + 1).fill(0);
  for (let i = 0; i <= n; i++) {
    paramVector[i] = Math.pow(t, n - i);
  }
  
  const bezierMatrix = getBezierMatrix(n);
  
  // T * M
  const coefficients = multiplyVectorMatrix(paramVector, bezierMatrix);
  
  // (T * M) * P
  return multiplyVectorPoints(coefficients, controlPoints);
}

function showMatrixBlock() {
  // degree of the Bezier curve based on control points
  const n = Math.max(1, controlPoints.length - 1);
  
  const tlRow = parseInt(document.getElementById('tl-row').value);
  const tlCol = parseInt(document.getElementById('tl-col').value);
  const brRow = parseInt(document.getElementById('br-row').value);
  const brCol = parseInt(document.getElementById('br-col').value);
  
  if (isNaN(tlRow) || isNaN(tlCol) || isNaN(brRow) || isNaN(brCol)) {
    showMatrixError("Please enter valid row and column numbers.");
    return;
  }
  
  const startRow = Math.min(tlRow, brRow);
  const endRow = Math.max(tlRow, brRow);
  const startCol = Math.min(tlCol, brCol);
  const endCol = Math.max(tlCol, brCol);
  
  // Check if we have enough control points for the requested matrix size
  if (endRow >= n + 1 || endCol >= n + 1) {
    showMatrixError(`Matrix dimensions exceed the current Bezier degree (${n}). Add more control points or reduce requested indices.`);
    return;
  }
  
  const fullMatrix = getBezierMatrix(n);
  
  // Extract the requested block
  const blockMatrix = [];
  for (let i = startRow; i <= endRow; i++) {
    const row = [];
    for (let j = startCol; j <= endCol; j++) {
      row.push(fullMatrix[i][j]);
    }
    blockMatrix.push(row);
  }
  
  // Display the matrix block
  displayMatrix(blockMatrix, startRow, startCol, endRow, endCol);
}

function showMatrixError(message) {
  const container = document.getElementById('matrix-block-container');
  if (container) {
    container.innerHTML = `<p class="error-message">${message}</p>`;
  }
}

function displayMatrix(matrix, startRow, startCol, endRow, endCol) {
  const container = document.getElementById('matrix-block-container');
  if (!container) return;
  
  let html = '';
  
  html += `<div class="matrix-info">Block size: ${matrix.length}×${matrix[0].length}</div>`;
  
  html += '<div class="matrix-display">';
  html += '<table class="matrix-table">';
  
  // Add header row with column indices
  html += '<tr><th></th>';
  for (let j = startCol; j <= endCol; j++) {
    html += `<th>Col ${j}</th>`;
  }
  html += '</tr>';
  
  // Add the matrix content with row indices
  for (let i = 0; i < matrix.length; i++) {
    html += `<tr><th>Row ${startRow + i}</th>`;
    
    for (let j = 0; j < matrix[i].length; j++) {
      const value = matrix[i][j];
      // Format the value nicely
      const formattedValue = value === 0 ? '0' : 
                             Number.isInteger(value) ? value.toString() : 
                             value.toFixed(4);
      html += `<td>${formattedValue}</td>`;
    }
    
    html += '</tr>';
  }
  
  html += '</table>';
  html += '</div>';
  
  container.innerHTML = html;
}

function drawAxes() {
  const c = document.getElementById("canvas");
  const ctx = c.getContext("2d");

  ctx.strokeStyle = "black";
  ctx.lineWidth = axesWidth;

  const centerX = c.width / 2 + offsetX;
  const centerY = c.height / 2 + offsetY;

  ctx.beginPath();

  // X-axis
  ctx.moveTo(0, centerY);
  ctx.lineTo(c.width, centerY);

  // X-axis arrowhead
  ctx.moveTo(c.width - axesMargin - 15, centerY - 10);
  ctx.lineTo(c.width - axesMargin, centerY);
  ctx.lineTo(c.width - axesMargin - 15, centerY + 10);

  // Y-axis
  ctx.moveTo(centerX, 0);
  ctx.lineTo(centerX, c.height);

  // Y-axis arrowhead
  ctx.moveTo(centerX - 10, axesMargin + 15);
  ctx.lineTo(centerX, axesMargin);
  ctx.lineTo(centerX + 10, axesMargin + 15);

  ctx.stroke();

  const gridUnit = getGridUnit();
  const pixelsPerUnit = getGridPixelSize();
  const gridPixels = pixelsPerUnit * gridUnit;

  function formatLabel(value) {
    if (Math.abs(value) >= 1 && value % 1 === 0) {
      return value.toString();
    }
    
    return value.toFixed(2);
  }

  let labelFrequency = 1;
  if (scale > 100) labelFrequency = 20;
  else if (scale > 50) labelFrequency = 10;
  else if (scale > 20) labelFrequency = 5;
  else if (scale > 5) labelFrequency = 2;
  else if (scale > 1) labelFrequency = 1;
  else if (scale > 0.5) labelFrequency = 1;
  else if (scale > 0.2) labelFrequency = 1;
  else labelFrequency = 1;

  ctx.lineWidth = 1.5;

  const visibleLeft = -centerX / gridPixels;
  const visibleRight = (c.width - centerX) / gridPixels;
  const visibleBottom = (c.height - centerY) / gridPixels;
  const visibleTop = -centerY / gridPixels;

  const startX = Math.ceil(visibleLeft / labelFrequency) * labelFrequency;
  const endX = Math.floor(visibleRight / labelFrequency) * labelFrequency;
  const startY = Math.ceil(visibleTop / labelFrequency) * labelFrequency;
  const endY = Math.floor(visibleBottom / labelFrequency) * labelFrequency;

  // X-axis ticks and labels
  for (let i = startX; i <= endX; i += labelFrequency) {
    if (i === 0) continue;

    const x = centerX + i * gridPixels;

    // Only draw if within canvas bounds
    if (x >= 0 && x <= c.width) {
      ctx.beginPath();
      ctx.moveTo(x, centerY - 5);
      ctx.lineTo(x, centerY + 5);
      ctx.stroke();

      const value = i * gridUnit;
      const formattedValue = formatLabel(Math.abs(value));

      ctx.fillStyle = "black";
      ctx.font = "bold 14px Arial";

      // Adjust position based on number length
      const xOffset = formattedValue.length > 2 ? 12 : 8;
      const valueDisplay = value < 0 ? "-" + formattedValue : formattedValue;
      ctx.fillText(valueDisplay, x - xOffset, centerY + 18);
    }
  }

  // Y-axis ticks and labels
  for (let i = startY; i <= endY; i += labelFrequency) {
    if (i === 0) continue; // Skip origin

    const y = centerY + i * gridPixels;

    // Only draw if within canvas bounds
    if (y >= 0 && y <= c.height) {
      ctx.beginPath();
      ctx.moveTo(centerX - 5, y);
      ctx.lineTo(centerX + 5, y);
      ctx.stroke();

      const value = -i * gridUnit;
      const formattedValue = formatLabel(Math.abs(value));

      ctx.fillStyle = "black";
      ctx.font = "bold 14px Arial";

      const xOffset = formattedValue.length > 2 ? 34 : 28;
      const valueDisplay = value < 0 ? "-" + formattedValue : formattedValue;
      ctx.fillText(valueDisplay, centerX - xOffset, y + 5);
    }
  }

  ctx.fillStyle = "black";
  ctx.font = "bold 20px Arial";
  ctx.fillText("X", c.width - axesMargin - 15, centerY - 15);
  ctx.fillText("Y", centerX + 15, axesMargin + 15);
  ctx.font = "bold 14px Arial";
  ctx.fillText("0", centerX - 15, centerY + 15);
}

function drawGrid() {
  const c = document.getElementById("canvas");
  const ctx = c.getContext("2d");

  ctx.strokeStyle = "lightgrey";
  ctx.lineWidth = 0.5;

  const gridUnit = getGridUnit();
  const pixelsPerUnit = getGridPixelSize();
  const gridPixels = pixelsPerUnit * gridUnit;

  const centerX = c.width / 2 + offsetX;
  const centerY = c.height / 2 + offsetY;

  const leftUnits = Math.ceil(centerX / gridPixels) + 1;
  const rightUnits = Math.ceil((c.width - centerX) / gridPixels) + 1;
  const topUnits = Math.ceil(centerY / gridPixels) + 1;
  const bottomUnits = Math.ceil((c.height - centerY) / gridPixels) + 1;

  let stepSize = 1;
  if (scale < 0.5) stepSize = 0.5; // Draw more lines at high zoom

  // vertical grid lines
  for (let i = -leftUnits; i <= rightUnits; i += stepSize) {
    if (Math.round(i) === i || scale < 0.5) {
      const x = centerX + i * gridPixels;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
  }

  // horizontal grid lines
  for (let i = -topUnits; i <= bottomUnits; i += stepSize) {
    if (Math.round(i) === i || scale < 0.5) {
      const y = centerY + i * gridPixels;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
  }
}

function addPointManually() {
  const xInput = document.getElementById("x-coordinate");
  const yInput = document.getElementById("y-coordinate");

  if (!xInput || !yInput) return;

  const x = parseFloat(xInput.value);
  const y = parseFloat(yInput.value);

  if (isNaN(x) || isNaN(y)) {
    alert("Please enter valid numeric coordinates");
    return;
  }

  // If point is successfully added, clear the input fields
  if (addControlPoint(x, y)) {
    redrawCanvas();
    xInput.value = "";
    yInput.value = "";
  }
}

function resizeCanvas() {
  const c = document.getElementById("canvas");
  c.width = c.offsetWidth;
  c.height = c.offsetHeight;
  redrawCanvas();
}

function setupCanvas() {
  const canvas = document.getElementById("canvas");

  // Add double-click event listener for adding points
  canvas.addEventListener("dblclick", function (event) {
    const rect = canvas.getBoundingClientRect();
    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    const pxPerCoord = cellSize * scale;
    const centerX = canvas.width / 2 + offsetX;
    const centerY = canvas.height / 2 + offsetY;

    const worldX = (mouseX - centerX + pointLocationError) / pxPerCoord; // offset correction
    const worldY = (centerY - mouseY) / pxPerCoord;

    addControlPoint(worldX, worldY);
    redrawCanvas();
  });
}

function handleDragStart(e) {
  // Store the index of the dragged item
  e.dataTransfer.setData("text/plain", e.target.getAttribute("data-index"));
  e.dataTransfer.effectAllowed = "move";
  e.target.classList.add("dragging");
}

function handleDragOver(e) {
  if (e.preventDefault) {
    e.preventDefault(); // Necessary to allow dropping
  }

  e.dataTransfer.dropEffect = "move";
  return false;
}

function handleDragEnter(e) {
  e.target.closest(".point-item")?.classList.add("drag-over");
}

function handleDragLeave(e) {
  e.target.closest(".point-item")?.classList.remove("drag-over");
}

function handleDrop(e) {
  e.stopPropagation(); // Stops some browsers from redirecting
  e.preventDefault();

  document.querySelectorAll(".point-item").forEach((item) => {
    item.classList.remove("drag-over");
  });

  const sourceIndex = parseInt(e.dataTransfer.getData("text/plain"));
  const destItem = e.target.closest(".point-item");
  if (!destItem) return false;
  const destIndex = parseInt(destItem.getAttribute("data-index"));

  if (sourceIndex === destIndex) return false;

  const [removedPoint] = controlPoints.splice(sourceIndex, 1);
  controlPoints.splice(destIndex, 0, removedPoint);

  updatePointsList();
  redrawCanvas();

  return false;
}

function handleDragEnd() {
  document.querySelectorAll(".point-item").forEach((item) => {
    item.classList.remove("dragging");
    item.classList.remove("drag-over");
  });
}

window.onload = function () {
  resizeCanvas();
  redrawCanvas();
  setupZoom();
  setupDrag();
  setupCanvas();
  
  document.getElementById("steps-input").addEventListener("change", function() {
    // within allowed range
    let value = parseInt(this.value) || 100;
    value = Math.max(10, Math.min(1000, value));
    this.value = value;
    redrawCanvas();
  });

  document.getElementById('t1').addEventListener('input', drawBezierCurve);
  document.getElementById('t2').addEventListener('input', drawBezierCurve);
  document.getElementById('rangeOnlyCheckbox').addEventListener('change', drawBezierCurve);

  // Add event listener for the matrix block button
  document.getElementById('show-matrix-block').addEventListener('click', showMatrixBlock);

  window.addEventListener("resize", resizeCanvas);
  updatePointsList();
};
