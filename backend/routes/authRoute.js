import express from 'express';
import { signUp, signIn, google, refreshToken, signOut } from '../controllers/authController.js'; // ✅ Added signOut here

const router = express.Router()

router.post('/signup', signUp)
router.post('/signin', signIn)
router.post('/google', google)
router.post('/refreshToken', refreshToken)

// ✅ Added the GET route for signout to match your sidebar component
router.get('/signout', signOut) 

export default router;