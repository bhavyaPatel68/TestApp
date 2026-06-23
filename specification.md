# AI Prompt: Dynamic Wheel Spinner Web App

Create a wheel spinner web app using **HTML, CSS, and JavaScript only** (no frameworks).

## Core Requirements

- Everything should be contained in three files:
  - `index.html`
  - `style.css`
  - `script.js`

- Users can enter their own wheel options.
- Include a large textarea where users can enter options, with **one option per line**.
- Include an **Update Wheel** button that rebuilds the wheel from the entered options.
- The wheel must automatically adjust to the number of entries provided:
  - 3 entries = 3 wheel sections
  - 10 entries = 10 wheel sections
  - 50 entries = 50 wheel sections
- Each wheel section should display its corresponding option text.
- The wheel should be drawn dynamically using the **HTML5 Canvas API**.
- Use multiple colors and cycle through them if there are many entries.
- Include a fixed pointer at the top of the wheel indicating the selected result.

## Spin Functionality

- Include a large **SPIN** button.
- When clicked:
  - Randomly choose a winning option.
  - Spin smoothly for several seconds.
  - Gradually slow down.
  - Stop exactly on the chosen option.
- Disable the spin button while the wheel is spinning.
- After the wheel stops:
  - Display the winning option clearly.
  - Add a celebratory animation.

## Validation

- If fewer than 2 options are entered:
  - Show an error message.
  - Do not allow spinning.

## User Interface

- Modern design.
- Rounded corners.
- Smooth animations.
- Shadows and clean spacing.
- Responsive layout for desktop and mobile.
- Dark mode appearance.

## Bonus Features

- Confetti animation when a winner is selected.
- Spinning sound effect.
- History section showing previous winners.
- Button to clear winner history.
- Save entries in localStorage so they persist after refresh.
- Allow editing entries without reloading the page.
- Add a Reset Wheel button.

## Code Requirements

- Write clean, beginner-friendly code.
- Add comments explaining important sections.
- Do not use external frameworks.
- Provide the complete code for:
  - `index.html`
  - `style.css`
  - `script.js`

The final result should feel like a polished wheel spinner website similar to popular online "spin the wheel" tools.