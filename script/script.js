import { initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

// Firebase web application configuration (Placeholders to be replaced in Firebase Console)
const firebaseConfig = {
    apiKey: "AIzaSyADGQkjUzXA9qtI5MkuNPwR9gV7RFxjtCI",
    authDomain: "portfolio-9ab73.firebaseapp.com",
    projectId: "portfolio-9ab73",
    storageBucket: "portfolio-9ab73.firebasestorage.app",
    messagingSenderId: "932302889824",
    appId: "1:932302889824:web:06b23f141eb691bb71b405"
  };

// Initialize Firebase App & Cloud Firestore Service
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
    // Typing Animation Data
    const roles = [
        "Python Developer",
        "Backend Developer",
        "Flask & REST API Engineer",
        "MCA Student @ Anna University"
    ];
    
    const typingTextElement = document.getElementById('typing-text');
    let roleIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typingDelay = 100;
    let erasingDelay = 50;
    let newTextDelay = 1500;

    function type() {
        const currentRole = roles[roleIndex];
        
        if (isDeleting) {
            typingTextElement.textContent = currentRole.substring(0, charIndex - 1);
            charIndex--;
            typingDelay = erasingDelay;
        } else {
            typingTextElement.textContent = currentRole.substring(0, charIndex + 1);
            charIndex++;
            typingDelay = 100;
        }

        if (!isDeleting && charIndex === currentRole.length) {
            typingDelay = newTextDelay;
            isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            roleIndex = (roleIndex + 1) % roles.length;
            typingDelay = 500;
        }

        setTimeout(type, typingDelay);
    }

    if (typingTextElement) {
        setTimeout(type, newTextDelay);
    }

    // Mobile Menu Toggle
    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });
    }

    // Close mobile menu when clicking a link
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            if (navLinks.classList.contains('active')) {
                navLinks.classList.remove('active');
            }
        });
    });

    // Contact Form Handler - Firebase Firestore Integration
    const contactForm = document.getElementById('contact-form');
    const formStatus = document.getElementById('form-status');

    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn ? submitBtn.textContent : 'Send Message';

            const nameInput = document.getElementById('name');
            const emailInput = document.getElementById('email');
            const messageInput = document.getElementById('message');

            const name = nameInput ? nameInput.value.trim() : '';
            const email = emailInput ? emailInput.value.trim() : '';
            const message = messageInput ? messageInput.value.trim() : '';

            // Client-side field validation
            if (!name || !email || !message) {
                formStatus.style.color = '#ef4444';
                formStatus.textContent = 'Please fill out all required fields.';
                return;
            }

            try {
                // UI state: processing submission
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Sending...';
                }
                formStatus.style.color = 'var(--text-muted)';
                formStatus.textContent = 'Sending your message...';

                // Save message document to Firestore collection
                await addDoc(collection(db, "contact_messages"), {
                    name: name,
                    email: email,
                    message: message,
                    createdAt: serverTimestamp()
                });

                // UI state: success
                formStatus.style.color = '#4ade80';
                formStatus.textContent = 'Message sent successfully!';
                contactForm.reset();
            } catch (error) {
                // UI state: failure
                console.error("Firestore submission error:", error);
                formStatus.style.color = '#ef4444';
                formStatus.textContent = 'Unable to send your message. Please try again.';
            } finally {
                // Restore button state
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalBtnText;
                }

                // Clear status message after 5 seconds
                setTimeout(() => {
                    if (formStatus.textContent === 'Message sent successfully!' || formStatus.textContent === 'Unable to send your message. Please try again.') {
                        formStatus.textContent = '';
                    }
                }, 5000);
            }
        });
    }
});
