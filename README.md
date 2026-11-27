# Signup Automation – Vrit Technologies QA Intern Task

## 1. Project Overview

This project automates the signup process of the Authorized Partner website using Playwright.

The automation is designed to complete the signup flow by interacting with signup forms, handling page navigation, and performing email verification using MailSlurp.

**Website:** https://authorized-partner.vercel.app/

## 2. Technologies and Tools Used

- Programming Language: JavaScript
- Automation Framework: Playwright
- Runtime Environment: Node.js
- Package Manager: npm
- Code Editor: Visual Studio Code
- Browser: Chromium
- Email Verification: MailSlurp
- Environment Configuration: dotenv

## 3. Environment and Version Details

The following tools and versions were used during development:

| Component | Version |
| Node.js | v25.8.2 |
| npm | 9.4.2 |
| Playwright | 1.65.1 |
| Chromium | 1255 |
| MailSlurp Client | 17.6.0 |
| dotenv | 18.0.10 |
| Operating System | Windows 11 |

## 4. Prerequisites

Before running the automation project, make sure you have installed:

- Node.js and npm
- Visual Studio Code (or another code editor)
- Git
- Internet connection
- MailSlurp account and API key

## 5. Project Setup and Installation

### Step 1: Create Project Folder

Created a project folder named `Signup_Automation` and opened it in Visual Studio Code.

### Step 2: Initialize Playwright

Opened the integrated terminal and executed: npm.cmd init playwright@latest

Selected JavaScript as the programming language and Chromium as the browser.
Playwright automatically generated the initial project structure and installed the required dependencies.

### Step 3: MailSlurp Setup

MailSlurp is used for receiving signup verification emails and retrieving the verification code automatically.

1. Created an account on MailSlurp.
2. Created an inbox to receive verification emails.
3. Configured the MailSlurp package in the project.
4. Created a `.env` file in the project root directory.
5. Added the MailSlurp API key:
```env
MAILSLURP_API_KEY=your_api_key
```
6. Added `.env` to `.gitignore` to protect the API key from being uploaded to GitHub.

**Note:** Users must provide their own MailSlurp API key to run the email verification process.

## 6. How to Run the Automation

### Step 1: Clone the Repository
git clone https://github.com/ItsMeSandhya/Vrit-QA-Intern-Task.git

### Step 2: Navigate to the Project Folder
cd Signup_Automation

### Step 3: Install Dependencies
npm install

### Step 4: Install Playwright Chromium Browser
npx.cmd playwright install chromium

### Step 5: Configure MailSlurp

Create a `.env` file in the project root directory and add your MailSlurp API key:

```env
MAILSLURP_API_KEY=your_api_key
```

### Step 6: Execute the Signup Automation

To run the signup test through the Login page:

npx.cmd playwright test tests/signup.spec.js --grep "Signup through Login" --project=chromium --headed --workers=1

To run the signup test through the Get Started button:

npx.cmd playwright test tests/signup.spec.js --grep "Signup through Get Started" --project=chromium --headed --workers=1

### Command Explanation

- `npx.cmd`: Executes locally installed npm packages.
- `playwright test`: Runs Playwright tests.
- `tests/signup.spec.js`: Specifies the test file.
- `-g "Signup through Login"`: Runs the test with the matching title.
- `--headed`: Runs the browser in headed mode (visible browser).
- `--project=chromium`: Executes the test using Chromium.
- `--workers=1`: Runs one test worker at a time.

## 7. Test Coverage

The automation covers the signup workflow through two entry points:
- Signup through the Login page.
- Signup through the Get Started button.

The following activities are covered:
- Navigation to the signup page.
- Acceptance of terms and conditions.
- Filling personal information.
- Form field validation.
- Email verification using MailSlurp and OTP retrieval.
- Entering agency details.
- Filling professional experience information.
- Entering business registration and preference details.
- Uploading required supporting documents.
- Submitting the signup form.

## 8. Project Submission

This repository contains the Playwright automation script, configuration files, execution instructions, and supporting test documentation.