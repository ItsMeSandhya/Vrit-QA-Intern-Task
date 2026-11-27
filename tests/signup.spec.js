
require('dotenv').config();

const { MailSlurp } = require('mailslurp-client');
const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

// ==========================================
// 1. Initialize MailSlurp
// ==========================================

const apiKey = process.env.MAILSLURP_API_KEY;

if (!apiKey) {
  throw new Error('MAILSLURP_API_KEY is missing in .env file');
}

const mailslurp = new MailSlurp({ apiKey });

console.log('MailSlurp API key loaded:', Boolean(apiKey));


// ==========================================
// 2. Generate Unique Test Data
// ==========================================

function getTestData(email) {

  const uniqueId = randomUUID().replace(/-/g, '');

  const uniquePhone =
    '98' + Math.floor(10000000 + Math.random() * 90000000);

  return {
    firstName: 'Test',
    lastName: 'QA',
    email,
    phoneNumber: uniquePhone,
    password: 'Tester@123',
    confirmPassword: 'Tester@123',

    // Agency Details
    agency_name: 'Test Agency',
    role_in_agency: 'Manager',
    agency_email: `testagency${uniqueId}@example.com`,
    agency_website: 'www.example.com',
    agency_address: 'Kathmandu, Nepal',
    region_of_operation: 'Nepal',

    // Professional Experience
    yearsOfExperience: '1 Year',
    studentsRecruitedAnnually: '5',
    focusArea: 'Undergraduate admission to Canada',
    successMetrics: '10%',
    servicesProvided: ['Career Counseling'],

    // Verification and Preferences
    businessRegistrationNumber: `REG-${uniqueId.slice(0, 8)}`,
    preferredCountry: 'Canada',
    preferredInstitutionType: 'Universities',
    certificationDetails: 'Certified Education Consultant'
  };
}


// ==========================================
// 3. Create MailSlurp Inbox
// ==========================================

async function createMailSlurpInbox() {

  const inbox = await mailslurp.createInbox();

  console.log('MailSlurp inbox created successfully.');
  console.log('Signup email:', inbox.emailAddress);

  return inbox;
}


// ==========================================
// 4. Open Website
// ==========================================

async function openWebsite(page) {

  await page.goto('https://authorized-partner.vercel.app/', {
    waitUntil: 'domcontentloaded',
    timeout: 90000
  });

  await expect(
    page.locator('a[href="/login"]:visible').first()
  ).toBeVisible({ timeout: 15000 });

  console.log('Website opened successfully.');
}


// ==========================================
// 5. Accept Terms and Conditions
// ==========================================

async function acceptTermsAndContinue(page) {

  const checkbox = page.locator('#remember');

  await expect(checkbox).toBeVisible();

  if (await checkbox.getAttribute('aria-checked') !== 'true') {
    await checkbox.click();
  }

  await expect(checkbox).toHaveAttribute(
    'aria-checked',
    'true'
  );

  const continueButton = page.getByRole('button', {
    name: 'Continue'
  });

  await expect(continueButton).toBeEnabled();

  await continueButton.click();

  await expect(
    page.getByText('Provide your personal details.')
  ).toBeVisible({ timeout: 15000 });

  console.log('Terms and conditions accepted.');
}


// ==========================================
// 6. Fill Personal Details
// ==========================================

async function fillPersonalDetails(page, testData) {

  // Fill personal information

  await page.locator('input[name="firstName"]')
    .fill(testData.firstName);

  await page.locator('input[name="lastName"]')
    .fill(testData.lastName);

  await page.locator('input[name="email"]')
    .fill(testData.email);

  await page.getByPlaceholder('00-00000000')
    .fill(testData.phoneNumber);

  const passwordFields = page.locator(
    'input[type="password"]'
  );

  await expect(passwordFields).toHaveCount(2);

  await passwordFields.nth(0).fill(testData.password);
  await passwordFields.nth(1).fill(testData.confirmPassword);


  // Verify all fields

  await expect(
    page.locator('input[name="firstName"]')
  ).toHaveValue(testData.firstName);

  await expect(
    page.locator('input[name="lastName"]')
  ).toHaveValue(testData.lastName);

  await expect(
    page.locator('input[name="email"]')
  ).toHaveValue(testData.email);

  await expect(
    page.getByPlaceholder('00-00000000')
  ).toHaveValue(testData.phoneNumber);


  // Check browser form validation

  const form = page.locator('form').last();

  const validation = await form.evaluate(form => {

    const invalidFields = [...form.elements]
      .filter(element =>
        typeof element.checkValidity === 'function' &&
        !element.checkValidity()
      )
      .map(element => ({
        name: element.name,
        value: element.value,
        message: element.validationMessage
      }));

    return {
      valid: form.checkValidity(),
      invalidFields
    };

  });

  console.log('Form validation:', validation);

  if (!validation.valid) {
    throw new Error(
      'Personal details form validation failed: ' +
      JSON.stringify(validation.invalidFields)
    );
  }

  console.log('Personal details filled successfully.');
  console.log('Signup email:', testData.email);
  console.log('Signup phone:', testData.phoneNumber);


  // Capture API errors

  const failedResponses = [];

  const responseListener = async response => {

    if (response.status() >= 400) {

      const errorInfo = {
        status: response.status(),
        url: response.url(),
        body: '',
        retryAfter: response.headers()['retry-after'] || null
      };

      try {
        errorInfo.body = await response.text();
      } catch (error) {
        errorInfo.body = 'Unable to read response body';
      }

      failedResponses.push(errorInfo);

      console.log('API ERROR:', errorInfo);
    }

  };

  page.on('response', responseListener);


  // Click Next

  const nextButton = page.getByRole('button', {
    name: 'Next',
    exact: true
  });

  await expect(nextButton).toBeVisible();
  await expect(nextButton).toBeEnabled();

  await nextButton.click();

  console.log('Next button clicked.');


  // Wait for email verification heading

  const verificationHeading = page.getByRole('heading', {
    name: 'Email Verification code',
    exact: true
  });

  try {

    await expect(verificationHeading).toBeVisible({
      timeout: 30000
    });

    console.log('Email verification page opened successfully.');

  } catch (error) {

    console.log('Email verification page did not open.');

    if (!page.isClosed()) {

      console.log('Current URL:', page.url());

      console.log('API failures:', failedResponses);

      try {

        const visibleText = await page.locator('body').innerText({
          timeout: 5000
        });

        console.log('Page content:', visibleText);

      } catch (readError) {

        console.log(
          'Unable to read page:',
          readError.message
        );

      }

    } else {

      console.log('Page was closed before debugging.');

    }

    const rateLimit = failedResponses.find(
      response => response.status === 429
    );

    if (rateLimit) {

      throw new Error(
        'Signup rejected by server: HTTP 429 Too Many Requests. ' +
        'Check the backend rate limit.'
      );

    }

    throw error;

  } finally {

    if (!page.isClosed()) {
      page.removeListener('response', responseListener);
    }

  }

}


// ==========================================
// 7. Verify Email Using MailSlurp OTP
// ==========================================

async function verifyEmail(page, inboxId) {

  // Wait for OTP verification page

  await expect(
    page.getByRole('heading', {
      name: 'Email Verification code',
      exact: true
    })
  ).toBeVisible({ timeout: 15000 });

  console.log('Waiting for verification email through MailSlurp...');


  // Receive email

  const email = await mailslurp.waitForLatestEmail(
    inboxId,
    60000,
    true
  );

  console.log('Verification email received.');
  console.log('Email subject:', email.subject);


  // Read email content

  const message = `${email.textBody || ''}\n${email.body || ''}`
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');


  // Extract OTP

  const otpMatch = message.match(
    /use the code below:\s*(\d{6})/i
  );

  if (!otpMatch) {
    throw new Error('OTP not found in verification email.');
  }

  const otp = otpMatch[1];

  console.log('OTP extracted successfully.');


  // Locate OTP textbox

  const otpInput = page.getByRole('textbox');

  await expect(otpInput).toBeVisible();

  await otpInput.fill(otp);

  await expect(otpInput).toHaveValue(otp);

  console.log('OTP entered successfully.');


  // Click Verify Code

  const verifyButton = page.getByRole('button', {
    name: 'Verify Code'
  });

  await expect(verifyButton).toBeEnabled();

  await verifyButton.click();

  console.log('Verify Code clicked.');


  // Wait for successful verification

  await expect(
    page.locator('input[name="agency_name"]')
  ).toBeVisible({ timeout: 30000 });

  console.log('Email verified successfully.');

}


// ==========================================
// 8. Fill Agency Details
// ==========================================

async function fillAgencyDetails(page, agencyData) {

  await page.locator('input[name="agency_name"]')
    .fill(agencyData.agency_name);

  await page.locator('input[name="role_in_agency"]')
    .fill(agencyData.role_in_agency);

  await page.locator('input[name="agency_email"]')
    .fill(agencyData.agency_email);

  await page.locator('input[name="agency_website"]')
    .fill(agencyData.agency_website);

  await page.locator('[name="agency_address"]')
    .fill(agencyData.agency_address);


  // Open region dropdown

  const regionDropdown = page.locator(
    'xpath=/html/body/div[4]/div[4]/div/div/div/div[2]/form/div[3]/div[2]/button'
  );

  await regionDropdown.click();


  // Select region

  const regionOption = page.getByRole('option', {
    name: agencyData.region_of_operation,
    exact: true
  });

  if (await regionOption.count() > 0) {

    await regionOption.first().click();

  } else {

    const regionText = page.getByText(
      agencyData.region_of_operation,
      { exact: true }
    ).last();

    await expect(regionText).toBeVisible();

    await regionText.click();

  }


  // Verify agency details

  await expect(
    page.locator('input[name="agency_name"]')
  ).toHaveValue(agencyData.agency_name);

  await expect(
    page.locator('input[name="agency_email"]')
  ).toHaveValue(agencyData.agency_email);

  await expect(
    page.locator('[name="agency_address"]')
  ).toHaveValue(agencyData.agency_address);


  // Submit agency details

  await page.locator('button[type="submit"]').click();

  console.log('Agency details submitted successfully.');

}


// ==========================================
// 9. Fill Professional Experience Details
// ==========================================

async function fillProfessionalExperience(page, experienceData) {

  // Year of Experience dropdown

  const experienceDropdown = page.locator(
    '//*[@id="_r_ro_-form-item"]'
  );

  await expect(experienceDropdown).toBeVisible({
    timeout: 15000
  });

  await experienceDropdown.click();


  // Select 1 Year

  const experienceOption = page.getByText('1 Year', {
    exact: true
  });

  await expect(experienceOption).toBeVisible({
    timeout: 10000
  });

  await experienceOption.click();

  console.log('Year of experience selected successfully.');


  // Number of Students Recruited Annually

  await page.locator('#\\_r_rq\\_-form-item')
    .fill(experienceData.studentsRecruitedAnnually);


  // Focus Area

  await page.locator('#\\_r_rr\\_-form-item')
    .fill(experienceData.focusArea);


  // Success Metrics

  await page.locator('#\\_r_rs\\_-form-item')
    .fill(experienceData.successMetrics);


  // Services Provided

  for (const service of experienceData.servicesProvided) {

    await page.getByText(service, {
      exact: true
    }).click();

  }


  // Verify entered details

  await expect(
    page.locator('#\\_r_rq\\_-form-item')
  ).toHaveValue(experienceData.studentsRecruitedAnnually);

  await expect(
    page.locator('#\\_r_rr\\_-form-item')
  ).toHaveValue(experienceData.focusArea);

  await expect(
    page.locator('#\\_r_rs\\_-form-item')
  ).toHaveValue(experienceData.successMetrics);


  // Click Next

  const nextButton = page.locator(
    'xpath=/html/body/div[4]/div[4]/div/div/div/div[2]/form/div[4]/button[2]'
  );

  await expect(nextButton).toBeVisible();
  await expect(nextButton).toBeEnabled();

  await nextButton.click();

  console.log('Professional experience details submitted successfully.');

}


// ==========================================
// 10. Verification and Preferences Details
// ==========================================

async function fillVerificationAndPreferences(page, verificationData) {

  // Business Registration Number

  await page.locator(
    'input[name="business_registration_number"]'
  ).fill(verificationData.businessRegistrationNumber);

  console.log('Business registration number entered.');


  // Preferred Countries

  const countryDropdown = page.locator(
    '//*[@id="_r_130_-form-item"]'
  );

  await expect(countryDropdown).toBeVisible();

  await countryDropdown.click();


  const countryOption = page.getByRole('option', {
    name: verificationData.preferredCountry,
    exact: true
  });

  await expect(countryOption).toBeVisible();

  await countryOption.click();

  console.log('Preferred country selected.');


  // Preferred Institution Types

  const universityCheckbox = page.locator(
    '//*[@id="_r_133_-form-item"]'
  );

  await universityCheckbox.check();

  console.log('Universities selected.');


  // Certification Details

  const certificationField = page.locator(
    'textarea[name="certification_details"], input[name="certification_details"]'
  );

  if (await certificationField.count() > 0) {

    await certificationField.fill(
      verificationData.certificationDetails
    );

  }


  // Upload PDF Documents

  const companyRegistrationPdf = path.resolve(
    __dirname,
    '../test-data/documents/company-registration.pdf'
  );

  const educationalCertificatesPdf = path.resolve(
    __dirname,
    '../test-data/documents/educational-certificates.pdf'
  );

  const fileInputs = page.locator('input[type="file"]');

  await expect(fileInputs).toHaveCount(2);

  await fileInputs.nth(0).setInputFiles(companyRegistrationPdf);

  await fileInputs.nth(1).setInputFiles(educationalCertificatesPdf);

  console.log('PDF documents uploaded.');


  // Final Submit

  const submitButton = page.locator(
    'xpath=/html/body/div[4]/div[4]/div/div/div/div[2]/form/div[4]/button[2]'
  );

  await expect(submitButton).toBeVisible();

  await expect(submitButton).toBeEnabled();

  await submitButton.click();

  console.log('Final signup submitted.');


  // NOTE:
  // Add an assertion for the actual success message or
  // registration confirmation shown by your website here.
}


// ==========================================
// 11. TEST 1: Signup Through Login
// ==========================================

test('Signup through Login', async ({ page }) => {

  test.setTimeout(240000);


  // Create MailSlurp inbox

  const inbox = await createMailSlurpInbox();


  // Generate test data

  const testData = getTestData(inbox.emailAddress);


  // Open website

  await openWebsite(page);


  // Click Login

  const loginLink = page.locator(
    'a[href="/login"]:visible'
  ).first();

  await expect(loginLink).toBeVisible();

  console.log('Clicking Login...');

  await loginLink.click();


  // Verify login page

  await expect(
    page.getByRole('heading', {
      name: 'Log in to Authorized Partner'
    })
  ).toBeVisible({ timeout: 15000 });

  console.log('Login page opened successfully.');


  // Click Signup

  const signupLink = page.locator(
    'xpath=/html/body/div[4]/div[1]/div[2]/form/div[3]/div/a'
  );

  await expect(signupLink).toBeVisible();

  await signupLink.click();

  console.log('Signup page opened.');


  // Complete signup

  await acceptTermsAndContinue(page);

  await fillPersonalDetails(page, testData);

  await verifyEmail(page, inbox.id);

  await fillAgencyDetails(page, testData);

  await fillProfessionalExperience(page, testData);

  await fillVerificationAndPreferences(page, testData);


  console.log('Signup through Login test completed successfully.');

});


// ==========================================
// 12. TEST 2: Signup Through Get Started
// ==========================================

test('Signup through Get Started', async ({ page }) => {

  test.setTimeout(240000);


  // Create MailSlurp inbox

  const inbox = await createMailSlurpInbox();


  // Generate test data

  const testData = getTestData(inbox.emailAddress);


  // Open website

  await openWebsite(page);


  // Click Get Started

  const getStartedLink = page.getByRole('link', {
    name: 'Get Started'
  }).first();

  await expect(getStartedLink).toBeVisible();

  await getStartedLink.click();

  console.log('Get Started clicked.');


  // Complete signup

  await acceptTermsAndContinue(page);

  await fillPersonalDetails(page, testData);

  await verifyEmail(page, inbox.id);

  await fillAgencyDetails(page, testData);

  await fillProfessionalExperience(page, testData);

  await fillVerificationAndPreferences(page, testData);


  console.log('Signup through Get Started test completed successfully.');

});
