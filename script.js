// ================================
// Job Scam & Fake Offer Verifier
// Main Application JavaScript
// ================================

// Global state
let verificationTools = null;
let dailyScans = 0;
let isPro = false;
const MAX_FREE_SCANS = 3;

// ================================
// Initialization
// ================================

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

async function initializeApp() {
    // Load verification tools from JSON
    await loadVerificationTools();
    
    // Initialize daily scan counter
    initializeDailyScans();
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup smooth scrolling for navigation
    setupSmoothScrolling();
}

// ================================
// Load Verification Tools
// ================================

async function loadVerificationTools() {
    try {
        const response = await fetch('data/tools.json');
        if (!response.ok) {
            throw new Error('Failed to load verification tools');
        }
        verificationTools = await response.json();
        console.log('Verification tools loaded successfully');
    } catch (error) {
        console.error('Error loading verification tools:', error);
        // Fallback to embedded tools if JSON fails to load
        verificationTools = getEmbeddedTools();
    }
}

// Embedded fallback tools
function getEmbeddedTools() {
    return {
        "checks": [
            {
                "id": "url_check",
                "name": "Job URL Analysis",
                "weight": 20,
                "patterns": {
                    "suspicious_domains": [".tk", ".ml", ".ga", "bit.ly", "tinyurl", "workfromhome", "easymoneyonline"],
                    "legitimate_indicators": ["linkedin.com/jobs", "indeed.com", "glassdoor.com", "company-careers"]
                }
            },
            {
                "id": "email_check",
                "name": "Email Domain Verification",
                "weight": 25,
                "patterns": {
                    "suspicious": ["@gmail.com", "@yahoo.com", "@outlook.com", "@hotmail.com", "noreply", "recruiting123"],
                    "legitimate": ["@company.com", "@organization.org", "hr@", "careers@", "talent@"]
                }
            },
            {
                "id": "company_check",
                "name": "Company Identity Validation",
                "weight": 20,
                "red_flags": ["LLC", "Limited", "no website", "unverified", "new company"]
            },
            {
                "id": "language_check",
                "name": "Scam Language Detection",
                "weight": 25,
                "scam_phrases": [
                    "pay upfront", "processing fee", "training fee", "guaranteed income",
                    "work from home easy money", "no experience required high pay",
                    "act now", "limited positions", "wire transfer", "gift card payment"
                ]
            },
            {
                "id": "database_check",
                "name": "Known Scam Database Match",
                "weight": 10,
                "known_scams": ["fake-recruiter@", "scam-company-inc", "phishing-job"]
            }
        ]
    };
}

// ================================
// Daily Scans Management
// ================================

function initializeDailyScans() {
    const today = new Date().toDateString();
    const lastScanDate = localStorage.getItem('lastScanDate');
    
    if (lastScanDate !== today) {
        // Reset daily counter
        dailyScans = 0;
        localStorage.setItem('dailyScans', '0');
        localStorage.setItem('lastScanDate', today);
    } else {
        dailyScans = parseInt(localStorage.getItem('dailyScans') || '0');
    }
    
    updateScansRemaining();
}

function incrementDailyScans() {
    dailyScans++;
    localStorage.setItem('dailyScans', dailyScans.toString());
    updateScansRemaining();
}

function updateScansRemaining() {
    const remaining = Math.max(0, MAX_FREE_SCANS - dailyScans);
    const remainingElement = document.getElementById('scansRemaining');
    if (remainingElement) {
        remainingElement.textContent = remaining;
        if (remaining === 0) {
            remainingElement.style.color = 'var(--accent-red)';
        }
    }
}

// ================================
// Event Listeners
// ================================

function setupEventListeners() {
    // Menu toggle for mobile
    const menuToggle = document.getElementById('menuToggle');
    const nav = document.getElementById('nav');
    
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            nav.classList.toggle('active');
        });
    }
    
    // Close mobile menu when clicking nav links
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            nav.classList.remove('active');
        });
    });
    
    // Verification form submission
    const verificationForm = document.getElementById('verificationForm');
    if (verificationForm) {
        verificationForm.addEventListener('submit', handleVerification);
    }
    
    // Close results button
    const closeResults = document.getElementById('closeResults');
    if (closeResults) {
        closeResults.addEventListener('click', () => {
            document.getElementById('results').style.display = 'none';
        });
    }
    
    // Upgrade button
    const upgradeBtn = document.getElementById('upgradeBtn');
    if (upgradeBtn) {
        upgradeBtn.addEventListener('click', () => {
            scrollToElement('pricing');
        });
    }
    
    // Contact form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactForm);
    }
}

// ================================
// Smooth Scrolling
// ================================

function setupSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            scrollToElement(targetId);
        });
    });
}

function scrollToElement(id) {
    const element = document.getElementById(id);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ================================
// Verification Engine
// ================================

async function handleVerification(e) {
    e.preventDefault();
    
    // Check daily scan limit for free users
    if (!isPro && dailyScans >= MAX_FREE_SCANS) {
        showAlert('Daily scan limit reached. Upgrade to Pro for unlimited scans.', 'warning');
        scrollToElement('pricing');
        return;
    }
    
    // Get form data
    const formData = {
        jobUrl: sanitizeInput(document.getElementById('jobUrl').value),
        email: sanitizeInput(document.getElementById('email').value),
        company: sanitizeInput(document.getElementById('company').value),
        message: sanitizeInput(document.getElementById('message').value)
    };
    
    // Validate required fields
    if (!formData.email || !formData.company) {
        showAlert('Please fill in all required fields.', 'error');
        return;
    }
    
    // Run verification
    const results = runVerificationChecks(formData);
    
    // Display results
    displayResults(results);
    
    // Increment scan counter
    incrementDailyScans();
    
    // Scroll to results
    setTimeout(() => {
        scrollToElement('results');
    }, 300);
}

function sanitizeInput(input) {
    if (!input) return '';
    return input.trim().replace(/[<>]/g, '');
}

function runVerificationChecks(data) {
    let trustScore = 100;
    let findings = [];
    let penalties = {};
    
    if (!verificationTools || !verificationTools.checks) {
        return {
            score: 0,
            riskLevel: 'danger',
            findings: [{
                type: 'negative',
                title: 'System Error',
                description: 'Unable to load verification tools. Please try again.'
            }]
        };
    }
    
    // Run each verification check
    verificationTools.checks.forEach(check => {
        switch(check.id) {
            case 'url_check':
                runUrlCheck(data.jobUrl, check, findings, penalties);
                break;
            case 'email_check':
                runEmailCheck(data.email, check, findings, penalties);
                break;
            case 'company_check':
                runCompanyCheck(data.company, check, findings, penalties);
                break;
            case 'language_check':
                runLanguageCheck(data.message, check, findings, penalties);
                break;
            case 'database_check':
                runDatabaseCheck(data, check, findings, penalties);
                break;
        }
    });
    
    // Calculate final trust score
    Object.values(penalties).forEach(penalty => {
        trustScore -= penalty;
    });
    
    trustScore = Math.max(0, Math.min(100, trustScore));
    
    // Determine risk level
    let riskLevel = 'safe';
    if (trustScore < 40) {
        riskLevel = 'danger';
    } else if (trustScore < 70) {
        riskLevel = 'warning';
    }
    
    return {
        score: trustScore,
        riskLevel: riskLevel,
        findings: findings
    };
}

// ================================
// Individual Verification Checks
// ================================

function runUrlCheck(url, check, findings, penalties) {
    if (!url) {
        findings.push({
            type: 'warning',
            title: check.name,
            description: 'No job URL provided. Unable to verify posting source.'
        });
        return;
    }
    
    const urlLower = url.toLowerCase();
    let isSuspicious = false;
    let isLegitimate = false;
    
    // Check for suspicious domains
    check.patterns.suspicious_domains.forEach(domain => {
        if (urlLower.includes(domain)) {
            isSuspicious = true;
        }
    });
    
    // Check for legitimate indicators
    check.patterns.legitimate_indicators.forEach(indicator => {
        if (urlLower.includes(indicator)) {
            isLegitimate = true;
        }
    });
    
    if (isSuspicious) {
        penalties.url = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: 'Suspicious domain detected. This URL uses a domain commonly associated with scams or shortened links.'
        });
    } else if (isLegitimate) {
        findings.push({
            type: 'positive',
            title: check.name,
            description: 'Job posted on recognized platform. The URL matches a legitimate job board.'
        });
    } else {
        findings.push({
            type: 'warning',
            title: check.name,
            description: 'Unknown job platform. Verify this website independently before proceeding.'
        });
        penalties.url = check.weight * 0.3;
    }
}

function runEmailCheck(email, check, findings, penalties) {
    if (!email) {
        penalties.email = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: 'No email provided for verification.'
        });
        return;
    }
    
    const emailLower = email.toLowerCase();
    let isSuspicious = false;
    let isLegitimate = false;
    
    // Check for suspicious patterns
    check.patterns.suspicious.forEach(pattern => {
        if (emailLower.includes(pattern)) {
            isSuspicious = true;
        }
    });
    
    // Check for legitimate patterns
    check.patterns.legitimate.forEach(pattern => {
        if (emailLower.includes(pattern)) {
            isLegitimate = true;
        }
    });
    
    if (isSuspicious) {
        penalties.email = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: 'Personal email domain detected. Legitimate recruiters typically use corporate email addresses.'
        });
    } else if (isLegitimate) {
        findings.push({
            type: 'positive',
            title: check.name,
            description: 'Corporate email domain verified. The recruiter uses a professional business email.'
        });
    } else {
        findings.push({
            type: 'warning',
            title: check.name,
            description: 'Unable to verify email domain. Research the company email format independently.'
        });
        penalties.email = check.weight * 0.2;
    }
}

function runCompanyCheck(company, check, findings, penalties) {
    if (!company) {
        penalties.company = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: 'No company name provided for verification.'
        });
        return;
    }
    
    const companyLower = company.toLowerCase();
    let hasRedFlags = false;
    
    // Check for red flags
    check.red_flags.forEach(flag => {
        if (companyLower.includes(flag.toLowerCase())) {
            hasRedFlags = true;
        }
    });
    
    if (hasRedFlags) {
        penalties.company = check.weight * 0.5;
        findings.push({
            type: 'warning',
            title: check.name,
            description: 'Verify company registration. The company name contains elements that require additional verification.'
        });
    } else {
        findings.push({
            type: 'positive',
            title: check.name,
            description: 'No immediate red flags detected. Company name appears standard, but verify independently.'
        });
    }
}

function runLanguageCheck(message, check, findings, penalties) {
    if (!message) {
        findings.push({
            type: 'warning',
            title: check.name,
            description: 'No message text provided. Unable to scan for scam language patterns.'
        });
        return;
    }
    
    const messageLower = message.toLowerCase();
    let scamPhrasesFound = [];
    
    // Check for scam phrases
    check.scam_phrases.forEach(phrase => {
        if (messageLower.includes(phrase.toLowerCase())) {
            scamPhrasesFound.push(phrase);
        }
    });
    
    if (scamPhrasesFound.length > 0) {
        penalties.language = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: `Scam indicators detected: "${scamPhrasesFound.slice(0, 2).join('", "')}". Legitimate jobs never require upfront payment.`
        });
    } else {
        findings.push({
            type: 'positive',
            title: check.name,
            description: 'No common scam phrases detected in the provided text.'
        });
    }
}

function runDatabaseCheck(data, check, findings, penalties) {
    const email = data.email.toLowerCase();
    const company = data.company.toLowerCase();
    let isKnownScam = false;
    
    // Check against known scam database
    check.known_scams.forEach(scam => {
        if (email.includes(scam) || company.includes(scam)) {
            isKnownScam = true;
        }
    });
    
    if (isKnownScam) {
        penalties.database = check.weight;
        findings.push({
            type: 'negative',
            title: check.name,
            description: 'ALERT: Match found in known scam database. This opportunity has been reported as fraudulent.'
        });
    } else {
        findings.push({
            type: 'positive',
            title: check.name,
            description: 'No matches found in our scam database.'
        });
    }
}

// ================================
// Display Results
// ================================

function displayResults(results) {
    const resultsSection = document.getElementById('results');
    const scoreValue = document.getElementById('scoreValue');
    const scoreFill = document.getElementById('scoreFill');
    const riskBadge = document.getElementById('riskBadge');
    const riskIcon = document.getElementById('riskIcon');
    const riskText = document.getElementById('riskText');
    const findingsContainer = document.getElementById('findings');
    
    // Show results section
    resultsSection.style.display = 'block';
    
    // Animate score
    animateScore(results.score, scoreValue, scoreFill);
    
    // Update risk badge
    updateRiskBadge(results.riskLevel, riskBadge, riskIcon, riskText);
    
    // Display findings
    displayFindings(results.findings, findingsContainer);
}

function animateScore(targetScore, scoreElement, fillElement) {
    let currentScore = 0;
    const duration = 1500;
    const steps = 60;
    const increment = targetScore / steps;
    const stepDuration = duration / steps;
    
    // Calculate stroke color based on score
    let strokeColor = '#10b981'; // green
    if (targetScore < 40) {
        strokeColor = '#ef4444'; // red
    } else if (targetScore < 70) {
        strokeColor = '#f59e0b'; // amber
    }
    
    fillElement.style.stroke = strokeColor;
    
    const interval = setInterval(() => {
        currentScore += increment;
        if (currentScore >= targetScore) {
            currentScore = targetScore;
            clearInterval(interval);
        }
        
        scoreElement.textContent = Math.round(currentScore);
        
        // Update circle progress (440 is the circumference)
        const offset = 440 - (440 * currentScore / 100);
        fillElement.style.strokeDashoffset = offset;
    }, stepDuration);
}

function updateRiskBadge(riskLevel, badge, icon, text) {
    badge.className = 'risk-badge ' + riskLevel;
    
    let iconHTML = '';
    let textContent = '';
    
    switch(riskLevel) {
        case 'safe':
            iconHTML = '✓';
            textContent = 'Likely Legitimate';
            break;
        case 'warning':
            iconHTML = '⚠';
            textContent = 'Suspicious - Proceed with Caution';
            break;
        case 'danger':
            iconHTML = '✕';
            textContent = 'Likely Scam - Do Not Proceed';
            break;
    }
    
    icon.textContent = iconHTML;
    text.textContent = textContent;
}

function displayFindings(findings, container) {
    container.innerHTML = '';
    
    findings.forEach(finding => {
        const findingElement = document.createElement('div');
        findingElement.className = `finding-item ${finding.type}`;
        
        let iconSVG = '';
        if (finding.type === 'positive') {
            iconSVG = '<svg class="finding-icon positive" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>';
        } else if (finding.type === 'negative') {
            iconSVG = '<svg class="finding-icon negative" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>';
        } else {
            iconSVG = '<svg class="finding-icon warning" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
        }
        
        findingElement.innerHTML = `
            ${iconSVG}
            <div class="finding-content">
                <h4>${escapeHtml(finding.title)}</h4>
                <p>${escapeHtml(finding.description)}</p>
            </div>
        `;
        
        container.appendChild(findingElement);
    });
}

// ================================
// Contact Form Handler
// ================================

function handleContactForm(e) {
    e.preventDefault();
    
    const formData = {
        name: sanitizeInput(document.getElementById('contactName').value),
        email: sanitizeInput(document.getElementById('contactEmail').value),
        subject: sanitizeInput(document.getElementById('contactSubject').value),
        message: sanitizeInput(document.getElementById('contactMessage').value)
    };
    
    // Validate
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
        showAlert('Please fill in all fields.', 'error');
        return;
    }
    
    // In production, this would send to a backend
    console.log('Contact form submitted:', formData);
    showAlert('Thank you for your message! We will respond within 24 hours.', 'success');
    
    // Reset form
    e.target.reset();
}

// ================================
// Utility Functions
// ================================

function showAlert(message, type) {
    alert(message);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ================================
// Additional Features
// ================================

// Sticky header on scroll
let lastScroll = 0;
window.addEventListener('scroll', () => {
    const header = document.getElementById('header');
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 100) {
        header.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
    } else {
        header.style.boxShadow = 'none';
    }
    
    lastScroll = currentScroll;
});

// Form validation enhancement
document.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('invalid', (e) => {
        e.preventDefault();
        input.classList.add('error');
    });
    
    input.addEventListener('input', () => {
        input.classList.remove('error');
    });
});