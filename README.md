# Bezier Curve Drawing

## Purpose

This project is an interactive web application for creating and visualizing Bezier curves using two different computational methods: the traditional parametric approach and the matrix-based method. It allows users to dynamically add control points, manipulate curve parameters, and explore different portions of the curve using parameter ranges.

## Key Features

- **Interactive Canvas**: Click or double-click to add control points on the canvas
- **Dual Calculation Methods**: 
  - Standard parametric Bezier curve calculation
  - Matrix-based method for Bezier curves with coefficient matrix visualization
- **Curve Customization**: Adjust curve smoothness by controlling the number of steps (10-1000)
- **Parameter Range Control**: Visualize specific portions of the curve using t1 and t2 parameters (0-1)
- **Matrix Block Viewer**: Inspect specific blocks of the Bezier coefficient matrix
- **Drag and Drop**: Reorder control points via drag-and-drop interface
- **Manual Coordinate Input**: Add points using exact X,Y coordinates
- **Zoom and Pan**: Navigate the canvas with mouse wheel zoom and drag-to-pan functionality
- **Point Management**: Edit, remove, or clear all control points

## Technologies Used

- **HTML5**: Structure and semantic markup
- **CSS3**: Styling with custom properties (CSS variables) for theming
- **JavaScript (ES6+)**: Core application logic and interactive features
  - Canvas API for 2D rendering
  - Event handling for mouse interactions (click, drag, wheel)
  - Parametric Bezier curve calculations
  - Matrix operations for alternative curve computation
  - Animation frame API for smooth rendering
- **DOM Manipulation**: Dynamic UI updates and control panel management

## How It Works

The application implements Bezier curves using the parametric equation:

$$B(t) = \sum_{i=0}^{n} \binom{n}{i} (1-t)^{n-i} t^i P_i$$

where $P_i$ are control points and $t \in [0, 1]$ is the parameter.

The matrix method represents the curve as:

$$B(t) = \mathbf{T} \cdot \mathbf{M} \cdot \mathbf{P}$$

where $\mathbf{T}$ is the parameter vector, $\mathbf{M}$ is the Bezier basis matrix, and $\mathbf{P}$ is the control point matrix.

## Usage

1. Open `index.html` in a modern web browser
2. Add control points by clicking on the canvas or using coordinate inputs
3. Toggle between parametric and matrix methods using the checkbox
4. Adjust curve steps for smoother or more segmented curves
5. Use parameter range controls to visualize specific portions
6. Zoom and pan to explore different areas of the coordinate plane
