const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const db = require('../config/database');
const { attachUserInfo } = require('../middleware/auth');

// Generate unique organization ID
function generateOrgId() {
    const prefix = 'ORG';
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
}

// Signup endpoint
router.post('/signup', async (req, res) => {
    try {
        const { 
            email, 
            password, 
            fullName, 
            role, 
            signupType, 
            orgId: existingOrgId, 
            orgName 
        } = req.body;

        // Validation
        if (!email || !password || !fullName || !signupType) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Please provide all required information' 
            });
        }

        let roleToAssign = role;

        let orgId = existingOrgId;

        // If creating new organization
        if (signupType === 'new') {
            if (!orgName) {
                return res.status(400).json({ 
                    error: 'Organization name required',
                    message: 'Please provide organization name' 
                });
            }

            orgId = generateOrgId();

            // Force creator to be an Admin
            roleToAssign = 'Admin';

            // Create organization
            await db.query(
                'INSERT INTO organizations (org_id, name) VALUES (?, ?)',
                [orgId, orgName]
            );
        } else if (signupType === 'join') {
            if (!role) {
                return res.status(400).json({ 
                    error: 'Role required',
                    message: 'Please select your role when joining an organization' 
                });
            }

            const joinableRoles = ['Logistics', 'Head of Department', 'Finance', 'Stores'];

            if (!joinableRoles.includes(role)) {
                return res.status(400).json({ 
                    error: 'Invalid role',
                    message: 'Please select a valid role for joining an organization' 
                });
            }

            // Verify organization exists
            const [orgs] = await db.query(
                'SELECT id FROM organizations WHERE org_id = ?',
                [existingOrgId]
            );

            if (orgs.length === 0) {
                return res.status(404).json({ 
                    error: 'Organization not found',
                    message: 'Invalid organization ID. Please check and try again.' 
                });
            }
        } else {
            return res.status(400).json({ 
                error: 'Invalid signup type',
                message: 'Signup type must be "new" or "join"' 
            });
        }

        // Check if user already exists in this organization
        const [existingUsers] = await db.query(
            'SELECT id FROM users WHERE org_id = ? AND email = ?',
            [orgId, email]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({ 
                error: 'User already exists',
                message: 'This email is already registered in this organization' 
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Create user
        const [result] = await db.query(
            'INSERT INTO users (org_id, email, password_hash, full_name, role) VALUES (?, ?, ?, ?, ?)',
            [orgId, email, passwordHash, fullName, roleToAssign]
        );

        // Log the signup
        await db.query(
            'INSERT INTO audit_logs (org_id, user_id, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)',
            [orgId, result.insertId, 'USER_SIGNUP', 'user', result.insertId, JSON.stringify({ email, role: roleToAssign })]
        );

        res.status(201).json({ 
            success: true,
            message: 'Account created successfully',
            orgId: orgId,
            userId: result.insertId
        });

    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'Failed to create account. Please try again.' 
        });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ 
                error: 'Missing credentials',
                message: 'Please provide email and password' 
            });
        }

        // Find user by email (across all organizations)
        const [users] = await db.query(
            'SELECT id, org_id, email, password_hash, full_name, role, is_active FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'Email or password is incorrect' 
            });
        }

        const user = users[0];

        // Check if user is active
        if (!user.is_active) {
            return res.status(403).json({ 
                error: 'Account disabled',
                message: 'Your account has been disabled. Please contact your administrator.' 
            });
        }

        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'Email or password is incorrect' 
            });
        }

        // Create session
        req.session.userId = user.id;
        req.session.email = user.email;
        req.session.role = user.role;
        req.session.orgId = user.org_id;
        req.session.fullName = user.full_name;

        // Log the login
        await db.query(
            'INSERT INTO audit_logs (org_id, user_id, action, entity_type, entity_id, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
            [user.org_id, user.id, 'USER_LOGIN', 'user', user.id, req.ip]
        );

        res.json({ 
            success: true,
            message: 'Login successful',
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                role: user.role,
                orgId: user.org_id
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ 
            error: 'Server error',
            message: 'Failed to log in. Please try again.' 
        });
    }
});

// Logout endpoint
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ 
                error: 'Logout failed',
                message: 'Failed to log out. Please try again.' 
            });
        }
        res.json({ 
            success: true,
            message: 'Logged out successfully' 
        });
    });
});

// Check session endpoint
router.get('/check', attachUserInfo, (req, res) => {
    if (req.user) {
        res.json({ 
            authenticated: true,
            user: req.user
        });
    } else {
        res.json({ 
            authenticated: false 
        });
    }
});

module.exports = router;
