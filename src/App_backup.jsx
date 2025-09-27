import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, query, onSnapshot, deleteDoc, updateDoc, getDocs, limit, orderBy, startAfter, endBefore, limitToLast, where } from 'firebase/firestore';

// --- SVG ICONS ---
const TennisBallIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.5 10.5a6 6 0 11-12 0 6 6 0 0112 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.22 18.32a8.003 8.003 0 0011.32 0" />
    </svg>
);
const UserGroupIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-2.377M12 6a3 3 0 11-6 0 3 3 0 016 0zM12 18H3a2 2 0 01-2-2V9a2 2 0 012-2h9a2 2 0 012 2v7a2 2 0 01-2 2z" />
    </svg>
);

// --- FIREBASE CONFIGURATION ---
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {
  apiKey: import.meta.env.VITE_APP_API_KEY,
  authDomain: import.meta.env.VITE_APP_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_APP_PROJECT_ID,
  storageBucket: import.meta.env.VITE_APP_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_APP_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_APP_APP_ID,
  measurementId: import.meta.env.VITE_APP_MEASUREMENT_ID
};
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-tennis-app';

console.log("import.meta.env.MODE :" + import.meta.env.MODE)

// --- FIREBASE INITIALIZATION ---
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// --- MAIN APP COMPONENT ---
export default function App() {
    const [user, setUser] = useState(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [showLoginPrompt, setShowLoginPrompt] = useState(false);
    const [currentPage, setCurrentPage] = useState('home');
    const [selectedMatch, setSelectedMatch] = useState(null);
    const [selectedPlayer, setSelectedPlayer] = useState(null);
    const [notification, setNotification] = useState({ message: '', type: '', visible: false });
    const [matchToDelete, setMatchToDelete] = useState(null);
    const [matchToShare, setMatchToShare] = useState(null);
    const [matchToUpdate, setMatchToUpdate] = useState(null);

    const showNotification = (message, type = 'success') => {
        setNotification({ message, type, visible: true });
        setTimeout(() => {
            setNotification({ message: '', type: '', visible: false });
        }, 3000);
    };

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user);
            setIsAuthReady(true);
        });
        return () => unsubscribe();
    }, []);

    const signInWithGoogle = async () => {
        const provider = new GoogleAuthProvider();
        try {
            await signInWithPopup(auth, provider);
            setShowLoginPrompt(false);
        } catch (error) {
            console.error("Error signing in with Google:", error);
            showNotification('Error signing in.', 'error');
        }
    };

    const signOutUser = async () => {
        try {
            await signOut(auth);
            setCurrentPage('home'); // Redirect to home on sign out
        } catch (error) {
            console.error("Error signing out:", error);
            showNotification('Error signing out.', 'error');
        }
    };

    const handleNavigation = (page, data = null) => {
        const protectedRoutes = ['playerRoster', 'addPlayer', 'editPlayer', 'newMatch', 'matchTracker', 'matchHistory', 'matchStats', 'settings'];
        if (protectedRoutes.includes(page) && !user) {
            setShowLoginPrompt(true);
            return;
        }
        
        if (page === 'matchTracker' || page === 'matchStats') {
            setSelectedMatch(data);
        }
        if (page === 'editPlayer') {
            setSelectedPlayer(data);
        }
        setCurrentPage(page);
    };
    
    const promptDelete = (match) => {
        setMatchToDelete(match);
    };

    const handleDeleteMatch = async () => {
        if (!matchToDelete || !user) return;
        const matchRef = doc(db, `artifacts/${appId}/users/${user.uid}/matches/${matchToDelete.id}`);
        try {
            await deleteDoc(matchRef);
            showNotification('Match deleted successfully!');
        } catch (error) {
            console.error("Error deleting match:", error);
            showNotification('Failed to delete match.', 'error');
        }
        setMatchToDelete(null);
    };

    const handleShareMatch = async (email) => {
        if (!matchToShare || !user || !email) return;

        const sharedMatchData = {
            ...matchToShare,
            sharedWithEmail: email,
            sharedBy: user.email,
            originalOwnerId: user.uid,
        };

        try {
            await addDoc(collection(db, `artifacts/${appId}/public/data/sharedMatches`), sharedMatchData);
            
            const subject = `Tennis Match shared by ${user.displayName || user.email}`;
            const body = `
                <p>Hello,</p>
                <p>${user.displayName || user.email} has shared a tennis match with you.</p>
                <p><strong>${matchToShare.players.team1.join(' & ')} vs ${matchToShare.players.team2.join(' & ')}</strong></p>
                <p>To view the match details, please visit the Tennis Score Tracker application.</p>
                <a href="${window.location.href}" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">View Match</a>
                <p>If you're not a user yet, you can sign up for free!</p>
                <p>Thanks,<br/>The Tennis Score Tracker Team</p>
            `;
            
            window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

            showNotification(`Match shared successfully with ${email}!`);
        } catch (error) {
            console.error("Error sharing match:", error);
            showNotification("Failed to share match.", "error");
        }
        setMatchToShare(null);
    };

    const handleUpdateScore = async (updatedMatch) => {
        if (!matchToUpdate || !user) return;
        const matchRef = doc(db, `artifacts/${appId}/users/${user.uid}/matches/${matchToUpdate.id}`);
        try {
            await setDoc(matchRef, updatedMatch);
            showNotification('Score updated successfully!');
        } catch (error) {
            console.error("Error updating score:", error);
            showNotification('Failed to update score.', 'error');
        }
        setMatchToUpdate(null);
    };


    const renderPage = () => {
        switch (currentPage) {
            case 'playerRoster':
                return user ? <PlayerRoster userId={user.uid} navigateTo={handleNavigation} /> : null;
            case 'addPlayer':
                 return user ? <PlayerProfileForm userId={user.uid} navigateTo={handleNavigation} showNotification={showNotification} /> : null;
            case 'editPlayer':
                 return user ? <PlayerProfileForm userId={user.uid} navigateTo={handleNavigation} playerId={selectedPlayer} showNotification={showNotification} /> : null;
            case 'newMatch':
                return user ? <NewMatchSetup userId={user.uid} navigateTo={handleNavigation} showNotification={showNotification} /> : null;
            case 'matchTracker':
                return user ? <MatchTracker userId={user.uid} matchId={selectedMatch} navigateTo={handleNavigation} promptUpdate={setMatchToUpdate} /> : null;
            case 'matchHistory':
                return user ? <MatchHistory userId={user.uid} navigateTo={handleNavigation} promptDelete={promptDelete} promptShare={setMatchToShare} promptUpdate={setMatchToUpdate} /> : null;
            case 'matchStats':
                return user ? <MatchStats userId={user.uid} matchId={selectedMatch} navigateTo={handleNavigation} showNotification={showNotification} /> : null;
            case 'settings':
                return user ? <Settings userId={user.uid} showNotification={showNotification} /> : null;
            case 'tennisWall':
                return <TennisWall navigateTo={handleNavigation} user={user} />;
            case 'howToUse':
                return <HowToUse />;
            default:
                return <HomePage navigateTo={handleNavigation} userId={user?.uid} />;
        }
    };

    if (!isAuthReady) {
        return <div className="flex justify-center items-center h-screen bg-gray-100"><div className="text-xl font-semibold">Loading...</div></div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
            <Notification message={notification.message} type={notification.type} visible={notification.visible} />
            <Navbar navigateTo={handleNavigation} signOutUser={signOutUser} user={user} />
            <main className="p-4 md:p-8">
                {renderPage()}
            </main>
            <Footer />
            {showLoginPrompt && <LoginPrompt signInWithGoogle={signInWithGoogle} onClose={() => setShowLoginPrompt(false)} />}
            {matchToDelete && <DeleteConfirmationModal onConfirm={handleDeleteMatch} onCancel={() => setMatchToDelete(null)} match={matchToDelete} />}
            {matchToShare && <ShareMatchModal onShare={handleShareMatch} onCancel={() => setMatchToShare(null)} match={matchToShare} userId={user.uid} />}
            {matchToUpdate && <UpdateScoreModal match={matchToUpdate} onUpdate={handleUpdateScore} onCancel={() => setMatchToUpdate(null)} />}
        </div>
    );
}

const Notification = ({ message, type, visible }) => {
    if (!visible) return null;

    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';

    return (
        <div className={`fixed top-5 right-5 text-white px-6 py-3 rounded-lg shadow-lg transition-transform transform ${visible ? 'translate-x-0' : 'translate-x-full'} ${bgColor} z-50`}>
            {message}
        </div>
    );
};


const LoginPrompt = ({ signInWithGoogle, onClose }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="p-10 bg-white rounded-lg shadow-xl text-center max-w-sm w-full relative">
            <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
            <div className="w-16 h-16 mx-auto text-green-500"><TennisBallIcon /></div>
            <h1 className="text-2xl font-bold mt-4 mb-2">Sign In Required</h1>
            <p className="text-gray-600 mb-8">Please sign in to access Tennis Score Tracker application.</p>
            <button
                onClick={signInWithGoogle}
                className="flex items-center justify-center w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm bg-white text-gray-700 hover:bg-gray-50 font-medium transition"
            >
                <svg className="w-5 h-5 mr-3" viewBox="0 0 48 48">
                    <path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#34A853" d="M46.98 24.55c0-1.57-.15-3.09-.42-4.55H24v8.51h12.8c-.57 3.02-2.31 5.45-4.92 7.18l7.98 6.19C45.02 39.46 48 32.68 48 24c0-.66-.05-1.32-.15-1.97L46.98 24.55z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.98-6.19c-2.16 1.45-4.92 2.3-8.02 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                    <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
                Sign in with Google
            </button>
        </div>
    </div>
);

const DeleteConfirmationModal = ({ onConfirm, onCancel, match }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="p-8 bg-white rounded-lg shadow-xl text-center max-w-sm w-full">
            <h2 className="text-2xl font-bold mb-4">Confirm Deletion</h2>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this match record? This action cannot be undone.</p>
            <p className="font-semibold mb-4">{match.players.team1.join(' & ')} vs {match.players.team2.join(' & ')}</p>
            <div className="flex justify-center space-x-4">
                <button onClick={onCancel} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-6 rounded">
                    Cancel
                </button>
                <button onClick={onConfirm} className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-6 rounded">
                    Delete
                </button>
            </div>
        </div>
    </div>
);

const ShareMatchModal = ({ onShare, onCancel, match, userId }) => {
    const [selectedEmail, setSelectedEmail] = useState('');
    const [shareableEmails, setShareableEmails] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchEmails = async () => {
            if (!userId) return;
            const settingsRef = doc(db, `artifacts/${appId}/users/${userId}/settings/main`);
            const docSnap = await getDoc(settingsRef);
            if (docSnap.exists()) {
                const emails = docSnap.data().shareEmails || [];
                setShareableEmails(emails);
                if (emails.length > 0) {
                    setSelectedEmail(emails[0]);
                }
            }
            setIsLoading(false);
        };
        fetchEmails();
    }, [userId]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onShare(selectedEmail);
    };

    if (isLoading) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="p-8 bg-white rounded-lg shadow-xl text-center max-w-sm w-full">
                    <p>Loading sharing options...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <form onSubmit={handleSubmit} className="p-8 bg-white rounded-lg shadow-xl text-center max-w-sm w-full">
                <h2 className="text-2xl font-bold mb-4">Share Match</h2>
                {shareableEmails.length > 0 ? (
                    <>
                        <p className="text-gray-600 mb-6">Select an email to share this match with.</p>
                        <select 
                            value={selectedEmail}
                            onChange={(e) => setSelectedEmail(e.target.value)}
                            className="form-input w-full mb-4"
                        >
                            {shareableEmails.map(email => (
                                <option key={email} value={email}>{email}</option>
                            ))}
                        </select>
                    </>
                ) : (
                    <p className="text-red-500 mb-6">You have no approved emails in your settings. Please add some to share matches.</p>
                )}
                <div className="flex justify-center space-x-4">
                    <button type="button" onClick={onCancel} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-6 rounded">
                        Cancel
                    </button>
                    <button type="submit" disabled={shareableEmails.length === 0} className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded disabled:opacity-50">
                        Share
                    </button>
                </div>
            </form>
        </div>
    );
};

// ---
const UpdateScoreModal = ({ match, onUpdate, onCancel }) => {
    const [team1Sets, setTeam1Sets] = React.useState(0);
    const [team2Sets, setTeam2Sets] = React.useState(0);
    const [team1Games, setTeam1Games] = React.useState(0);
    const [team2Games, setTeam2Games] = React.useState(0);
    const [team1Points, setTeam1Points] = React.useState("0");
    const [team2Points, setTeam2Points] = React.useState("0");
    const [team1Tiebreak, setTeam1Tiebreak] = React.useState(0);
    const [team2Tiebreak, setTeam2Tiebreak] = React.useState(0);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState("");

    React.useEffect(() => {
        if (!match || !match.ownerId || !match.id) {
            setLoading(false);
            return;
        }

        const loadMatchData = async () => {
            const matchRef = doc(db, "artifacts", appId, "users", match.ownerId, "matches", match.id);
            const snapshot = await getDoc(matchRef);

            if (snapshot.exists()) {
                const data = snapshot.data();

                setTeam1Sets(data.score.team1.sets);
                setTeam2Sets(data.score.team2.sets);
                setTeam1Games(data.score.team1.games);
                setTeam2Games(data.score.team2.games);
                setTeam1Points(data.score.team1.points);
                setTeam2Points(data.score.team2.points);
                setTeam1Tiebreak(data.score.team1.tiebreak || 0);
                setTeam2Tiebreak(data.score.team2.tiebreak || 0);
            }

            setLoading(false);
        };

        loadMatchData();
    }, [match]);

    const validateScore = () => {
        setError("");

        const validPoints = ["0", "15", "30", "40", "Ad"];

        if (
            team1Sets < 0 || team2Sets < 0 ||
            team1Games < 0 || team2Games < 0 ||
            team1Tiebreak < 0 || team2Tiebreak < 0
        ) {
            return "Scores cannot be negative.";
        }

        if (team1Games > 7 || team2Games > 7) {
            return "Games cannot be greater than 7.";
        }

        if (!validPoints.includes(team1Points) || !validPoints.includes(team2Points)) {
            return "Points must be 0, 15, 30, 40, or Ad.";
        }

        if ((team1Games === 6 && team2Games === 6) &&
            (team1Tiebreak === 0 && team2Tiebreak === 0)) {
            return "Tiebreak score required when games are 6–6.";
        }

        if ((team1Games === 7 && team2Games === 7) ||
            (team1Games === 6 && team2Games === 6 && (team1Tiebreak === team2Tiebreak))) {
            return "Invalid final game/tiebreak score.";
        }

        return "";
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const validationMessage = validateScore();
        if (validationMessage) {
            setError(validationMessage);
            return;
        }

        const updatedMatch = {
            id: match.id,
            ownerId: match.ownerId,
            type: match.type,
            players: {
                team1: match.players.team1,
                team2: match.players.team2
            },
            playerIds: {
                team1: match.playerIds.team1,
                team2: match.playerIds.team2
            },
            score: {
                team1: {
                    sets: parseInt(team1Sets) || 0,
                    games: parseInt(team1Games) || 0,
                    points: team1Points,
                    tiebreak: parseInt(team1Tiebreak) || 0
                },
                team2: {
                    sets: parseInt(team2Sets) || 0,
                    games: parseInt(team2Games) || 0,
                    points: team2Points,
                    tiebreak: parseInt(team2Tiebreak) || 0
                },
                mode: match.score.mode
            },
            format: {
                setFormat: match.format.setFormat,
                adScoring: match.format.adScoring,
                superTiebreak: match.format.superTiebreak,
                setsToWin: match.format.setsToWin
            },
            details: match.details,
            notes: match.notes,
            sets: match.sets,
            games: match.games,
            pointHistory: match.pointHistory,
            startTime: match.startTime,
            endTime: match.endTime,
            currentPointStartTime: match.currentPointStartTime,
            currentGameStartTime: match.currentGameStartTime,
            currentSetStartTime: match.currentSetStartTime,
            server: match.server,
            status: match.status,
            //status: "completed",
            createdAt: match.createdAt,
            isPrivate: match.isPrivate,
            stats: match.stats,
            lastUpdated: new Date().toISOString()
        };

        onUpdate(updatedMatch);
    };

    if (loading) {
        return (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white p-6 rounded shadow-lg text-center">
                    Loading current score...
                </div>
            </div>
        );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <form
                onSubmit={handleSubmit}
                className="p-8 bg-white rounded-lg shadow-xl text-center max-w-md w-full"
            >
                <h2 className="text-2xl font-bold mb-4">Update Match Score</h2>
                <p className="mb-4 text-gray-600 font-semibold">
                    {match.players.team1.join(" & ")} vs {match.players.team2.join(" & ")}
                </p>

                {error && (
                    <div className="bg-red-100 text-red-700 p-2 mb-4 rounded">
                        {error}
                    </div>
                )}

                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div></div>
                    <div className="font-bold text-green-600">Team 1</div>
                    <div className="font-bold text-blue-600">Team 2</div>

                    <label className="font-semibold">Sets</label>
                    <input type="number" value={team1Sets} onChange={(e) => setTeam1Sets(e.target.value)} className="form-input" />
                    <input type="number" value={team2Sets} onChange={(e) => setTeam2Sets(e.target.value)} className="form-input" />

                    <label className="font-semibold">Games</label>
                    <input type="number" value={team1Games} onChange={(e) => setTeam1Games(e.target.value)} className="form-input" />
                    <input type="number" value={team2Games} onChange={(e) => setTeam2Games(e.target.value)} className="form-input" />

                    <label className="font-semibold">Points</label>
                    <input type="text" value={team1Points} onChange={(e) => setTeam1Points(e.target.value)} className="form-input" />
                    <input type="text" value={team2Points} onChange={(e) => setTeam2Points(e.target.value)} className="form-input" />

                    <label className="font-semibold">Tiebreak</label>
                    <input type="number" value={team1Tiebreak} onChange={(e) => setTeam1Tiebreak(e.target.value)} className="form-input" />
                    <input type="number" value={team2Tiebreak} onChange={(e) => setTeam2Tiebreak(e.target.value)} className="form-input" />
                </div>

                <div className="flex justify-center space-x-4">
                    <button type="button" onClick={onCancel} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-6 rounded">
                        Cancel
                    </button>
                    <button type="submit" className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded">
                        Save
                    </button>
                </div>
            </form>
        </div>
    );
};
// ---




// --- UI COMPONENTS ---
const Navbar = ({ navigateTo, signOutUser, user }) => {
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

    return (
        <nav className="bg-green-600 text-white shadow-lg">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <button onClick={() => navigateTo('home')} className="flex items-center space-x-2">
                            <TennisBallIcon />
                            <span className="font-bold text-xl">Tennis Score Tracker</span>
                        </button>
                    </div>
                    <div className="hidden md:flex items-center">
                        <div className="ml-10 flex items-baseline space-x-4">
                            <button onClick={() => navigateTo('newMatch')} className="nav-link">New Match</button>
                            <button onClick={() => navigateTo('playerRoster')} className="nav-link">Player Roster</button>
                            <button onClick={() => navigateTo('matchHistory')} className="nav-link">History</button>
                            <button onClick={() => navigateTo('tennisWall')} className="nav-link">Tennis Wall</button>
                            <button onClick={() => navigateTo('howToUse')} className="nav-link">How to Use</button>
                            {user && (
                            <button onClick={() => navigateTo('settings')} className="nav-link">Settings</button>
                            )}
                        </div>
                        {user && (
                            <div className="ml-4 relative">
                                <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="flex text-sm border-2 border-transparent rounded-full focus:outline-none focus:border-white transition">
                                    <img className="h-8 w-8 rounded-full" src={user.photoURL || `https://placehold.co/32x32/EBF4FF/7F9CF5?text=${user.email[0].toUpperCase()}`} alt="User profile" />
                                </button>
                                {isProfileMenuOpen && (
                                    <div className="origin-top-right absolute right-0 mt-2 w-48 rounded-md shadow-lg py-1 bg-white ring-1 ring-black ring-opacity-5 focus:outline-none">
                                        <button onClick={() => { signOutUser(); setIsProfileMenuOpen(false); }} className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                            Sign Out
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <div className="md:hidden">
                         <select onChange={(e) => {
                             const page = e.target.value;
                             if (page === 'signOut') {
                                 signOutUser();
                             } else {
                                 navigateTo(page);
                             }
                         }} className="bg-green-700 text-white rounded p-2" defaultValue="">
                            <option value="" disabled>Menu</option>
                            <option value="newMatch">New Match</option>
                            <option value="playerRoster">Roster</option>
                            <option value="matchHistory">History</option>
                            <option value="tennisWall">Wall</option>
                            <option value="howToUse">How to Use</option>
                            <option value="settings">Settings</option>
                            {user && <option value="signOut">Sign Out</option>}
                        </select>
                    </div>
                </div>
            </div>
        </nav>
    );
};

const Footer = () => (
    <footer className="bg-gray-800 text-white text-center p-4 mt-8">
        <p>&copy; 2025 Tennis Score Tracker. All Rights Reserved.</p>
    </footer>
);

const HomePage = ({ navigateTo, userId }) => {
    const headerImageUrl = "tennis_wall.png";

    return (
        <div>
            <div className="relative h-64 md:h-96 bg-cover bg-center rounded-lg shadow-lg mb-12" style={{ backgroundImage: `url(${headerImageUrl})` }}>
                <div className="relative inset-0 bg-black/50 rounded-lg flex flex-col items-center justify-center text-white p-4">
                    <h1 className="text-4xl md:text-6xl font-bold mb-4">Welcome to the Court!</h1>
                    <p className="text-lg md:text-xl">Your ultimate companion for tracking tennis matches, stats, and more.</p>
                </div>
            </div>
            
            <div className="text-center">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
                    <HomeCard title="Start a New Match" description="Track scores live for singles or doubles." icon=" M13 10V3L4 14h7v7l9-11h-7z" onClick={() => navigateTo('newMatch')} />
                    <HomeCard title="Manage Player Roster" description="Create and edit detailed player profiles." icon="M17 20h5v-2a3 3 0 00-5.356-2.377M12 6a3 3 0 11-6 0 3 3 0 016 0zM12 18H3a2 2 0 01-2-2V9a2 2 0 012-2h9a2 2 0 012 2v7a2 2 0 01-2 2z" onClick={() => navigateTo('playerRoster')} />
                    <HomeCard title="The Tennis Wall" description="See public match results from the community." icon="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7 7-7-7m14 0v10a1 1 0 01-1 1h-3" onClick={() => navigateTo('tennisWall')} />
                </div>
                 {userId && <div className="mt-8 p-4 bg-gray-200 rounded-lg max-w-2xl mx-auto">
                    <h3 className="font-semibold text-gray-700">Your User ID (for sharing):</h3>
                    <p className="text-sm text-gray-600 bg-white p-2 rounded mt-2 break-all">{userId}</p>
                </div>}
            </div>
        </div>
    );
};

const HomeCard = ({ title, description, icon, onClick }) => (
    <div onClick={onClick} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 border border-gray-200 cursor-pointer">
        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
            </svg>
        </div>
        <h3 className="text-xl font-bold mb-2 text-left">{title}</h3>
        <p className="text-gray-600 text-left">{description}</p>
    </div>
);


// --- PAGE COMPONENTS ---

const PlayerRoster = ({ userId, navigateTo }) => {
    const [players, setPlayers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!userId) {
            setIsLoading(false);
            return;
        }
        setError(null);
        const q = query(collection(db, `artifacts/${appId}/users/${userId}/players`));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const playersData = [];
            querySnapshot.forEach((doc) => {
                playersData.push({ id: doc.id, ...doc.data() });
            });
            setPlayers(playersData);
            setIsLoading(false);
        }, (err) => {
            console.error("Error fetching player roster:", err);
            setError("Could not load player roster. Please check your connection and Firestore project configuration.");
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [userId]);

    const homePlayers = players.filter(p => p.playerType === 'home' || !p.playerType);
    const opponents = players.filter(p => p.playerType === 'opponent');

    const PlayerCard = ({ player }) => (
        <div key={player.id} className="bg-white p-4 rounded-lg shadow-md flex flex-col items-center text-center">
            <img src={player.photoUrl || 'https://placehold.co/100x100/EBF4FF/7F9CF5?text=Player'} alt={`${player.firstName} ${player.lastName}`} className="w-24 h-24 rounded-full object-cover mb-4 border-4 border-gray-200"/>
            <h3 className="text-xl font-bold">{player.firstName} {player.lastName}</h3>
            <p className="text-gray-500">{player.skillLevel}</p>
            <button onClick={() => navigateTo('editPlayer', player.id)} className="mt-4 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-1 px-3 rounded text-sm">
                Edit Profile
            </button>
        </div>
    );

    if (isLoading) {
        return (
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-bold">Player Roster</h2>
                    <div className="bg-gray-300 h-10 w-32 rounded animate-pulse"></div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-white p-4 rounded-lg shadow-md flex flex-col items-center text-center">
                            <div className="w-24 h-24 rounded-full bg-gray-300 animate-pulse mb-4"></div>
                            <div className="h-6 w-3/4 bg-gray-300 animate-pulse rounded mb-2"></div>
                            <div className="h-4 w-1/2 bg-gray-300 animate-pulse rounded"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (error) return <div className="text-center p-8 text-red-500 bg-red-100 rounded-lg">{error}</div>;

    return (
        <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold">Player Roster</h2>
                <button onClick={() => navigateTo('addPlayer', true)} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
                    Add New Player
                </button>
            </div>
            
            <div>
                <h3 className="text-2xl font-semibold mb-4 border-b pb-2 text-green-700">Home Players</h3>
                {homePlayers.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {homePlayers.map(player => <PlayerCard key={player.id} player={player} />)}
                    </div>
                ) : (
                    <p className="text-gray-500">No home players found. Add one to get started!</p>
                )}
            </div>

            <div className="mt-12">
                <h3 className="text-2xl font-semibold mb-4 border-b pb-2 text-blue-700">Opponents</h3>
                {opponents.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {opponents.map(player => <PlayerCard key={player.id} player={player} />)}
                    </div>
                ) : (
                    <p className="text-gray-500">No opponents found.</p>
                )}
            </div>
        </div>
    );
};

const PlayerProfileForm = ({ userId, navigateTo, playerId, showNotification }) => {
    const [profile, setProfile] = useState({
        firstName: '', lastName: '', gender: '', age: '', nationality: '',
        photoUrl: '', preferredHand: 'Right', racketType: '', skillLevel: 'Intermediate',
        ustaNumber: '', utr: '', wtn: '', notes: [], itfTennisId: '', playerType: 'home'
    });
    const [note, setNote] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const isEditing = !!playerId;
    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);

    // Comprehensive list of countries
    const countries = ["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo, Democratic Republic of the","Congo, Republic of the","Costa Rica","Cote d'Ivoire","Croatia","Cuba","Cyprus","Czechia","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kosovo","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"];

    useEffect(() => {
        if (isEditing) {
            const fetchProfile = async () => {
                const docRef = doc(db, `artifacts/${appId}/users/${userId}/players/${playerId}`);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setProfile({ ...data, notes: Array.isArray(data.notes) ? data.notes : [] });
                }
                setIsLoading(false);
            };
            fetchProfile();
        } else {
            setIsLoading(false);
        }
    }, [userId, playerId, isEditing]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
        if (name === 'nationality') {
            if (value) {
                const filteredSuggestions = countries.filter(country =>
                    country.toLowerCase().startsWith(value.toLowerCase())
                );
                setSuggestions(filteredSuggestions);
                setShowSuggestions(true);
            } else {
                setShowSuggestions(false);
            }
        }
    };

    const handleSuggestionClick = (country) => {
        setProfile(prev => ({ ...prev, nationality: country }));
        setShowSuggestions(false);
    };

    const handleAddNote = () => {
        if (note.trim() === '') return;
        const newNote = {
            text: note,
            date: new Date().toISOString()
        };
        setProfile(prev => ({ ...prev, notes: [newNote, ...prev.notes] }));
        setNote('');
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!userId || !profile.firstName || !profile.lastName) {
            showNotification("First and Last name are required.", "error");
            return;
        }
        if (profile.age && profile.age < 5) {
            showNotification("Player age cannot be less than 5.", "error");
            return;
        }
        try {
            const docRef = isEditing 
                ? doc(db, `artifacts/${appId}/users/${userId}/players/${playerId}`)
                : doc(collection(db, `artifacts/${appId}/users/${userId}/players`));
            
            await setDoc(docRef, profile, { merge: true });
            showNotification(`Player profile ${isEditing ? 'updated' : 'saved'} successfully!`);
            navigateTo('playerRoster');
        } catch (error) {
            console.error("Error saving profile:", error);
            showNotification("Failed to save profile.", "error");
        }
    };

    if (isLoading) return <div>Loading profile form...</div>;

    const racketBrands = ["Wilson", "Babolat", "Head", "Yonex", "Tecnifibre", "Dunlop", "Prince", "ProKennex"];

    return (
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-6 text-center">{isEditing ? 'Edit Player Profile' : 'Add New Player'}</h2>
            <form onSubmit={handleSave} className="space-y-6">
                <div>
                    <h3 className="text-xl font-semibold border-b pb-2 mb-4">Player Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="firstName" className="block text-sm font-bold mb-1">First Name*</label>
                            <input id="firstName" name="firstName" value={profile.firstName} onChange={handleChange} placeholder="First Name" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="lastName" className="block text-sm font-bold mb-1">Last Name*</label>
                            <input id="lastName" name="lastName" value={profile.lastName} onChange={handleChange} placeholder="Last Name" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="age" className="block text-sm font-bold mb-1">Age</label>
                            <select id="age" name="age" value={profile.age} onChange={handleChange} className="form-input">
                                <option value="">Select Age</option>
                                {Array.from({ length: 96 }, (_, i) => i + 5).map(age => (
                                    <option key={age} value={age}>{age}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="gender" className="block text-sm font-bold mb-1">Gender</label>
                            <select id="gender" name="gender" value={profile.gender} onChange={handleChange} className="form-input">
                                <option value="">Select Gender</option>
                                <option>Male</option>
                                <option>Female</option>
                            </select>
                        </div>
                        <div className="relative">
                            <label htmlFor="nationality" className="block text-sm font-bold mb-1">Nationality</label>
                            <input 
                                id="nationality"
                                name="nationality" 
                                value={profile.nationality} 
                                onChange={handleChange} 
                                placeholder="Nationality" 
                                className="form-input w-full"
                                onFocus={() => profile.nationality && setShowSuggestions(true)}
                                onBlur={() => setTimeout(() => setShowSuggestions(false), 100)} // Delay to allow click
                            />
                            {showSuggestions && suggestions.length > 0 && (
                                <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto">
                                    {suggestions.map(country => (
                                        <li 
                                            key={country} 
                                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                                            onMouseDown={() => handleSuggestionClick(country)} // Use onMouseDown to fire before blur
                                        >
                                            {country}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div>
                            <label htmlFor="photoUrl" className="block text-sm font-bold mb-1">Photo URL</label>
                            <input id="photoUrl" name="photoUrl" value={profile.photoUrl} onChange={handleChange} placeholder="Photo URL" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="preferredHand" className="block text-sm font-bold mb-1">Preferred Hand</label>
                            <select id="preferredHand" name="preferredHand" value={profile.preferredHand} onChange={handleChange} className="form-input">
                                <option>Right</option>
                                <option>Left</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="racketType" className="block text-sm font-bold mb-1">Racket</label>
                            <select id="racketType" name="racketType" value={profile.racketType} onChange={handleChange} className="form-input">
                                <option value="">Select Racket</option>
                                {racketBrands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                            </select>
                        </div>
                        <div>
                            <label htmlFor="skillLevel" className="block text-sm font-bold mb-1">Skill Level</label>
                            <select id="skillLevel" name="skillLevel" value={profile.skillLevel} onChange={handleChange} className="form-input">
                                <option>Beginner</option>
                                <option>Intermediate</option>
                                <option>Advanced</option>
                                <option>Pro</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="ustaNumber" className="block text-sm font-bold mb-1">USTA Number</label>
                            <input id="ustaNumber" name="ustaNumber" value={profile.ustaNumber} onChange={handleChange} placeholder="USTA Number" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="itfTennisId" className="block text-sm font-bold mb-1">ITF Tennis ID</label>
                            <input id="itfTennisId" name="itfTennisId" value={profile.itfTennisId} onChange={handleChange} placeholder="ITF Tennis ID" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="utr" className="block text-sm font-bold mb-1">UTR Rating</label>
                            <input id="utr" name="utr" value={profile.utr} onChange={handleChange} placeholder="UTR Rating" className="form-input" />
                        </div>
                        <div>
                            <label htmlFor="wtn" className="block text-sm font-bold mb-1">ITF World Tennis Number (WTN)</label>
                            <input id="wtn" name="wtn" value={profile.wtn} onChange={handleChange} placeholder="ITF World Tennis Number (WTN)" className="form-input" />
                        </div>
                         <div className="md:col-span-2">
                            <h4 className="text-sm font-bold mb-2">Player Type</h4>
                            <div className="flex space-x-4">
                                <label className="flex items-center">
                                    <input type="radio" name="playerType" value="home" checked={profile.playerType === 'home'} onChange={handleChange} className="form-radio text-green-500" />
                                    <span className="ml-2">Home Player</span>
                                </label>
                                <label className="flex items-center">
                                    <input type="radio" name="playerType" value="opponent" checked={profile.playerType === 'opponent'} onChange={handleChange} className="form-radio text-blue-500" />
                                    <span className="ml-2">Opponent</span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>

                <div>
                    <h3 className="text-xl font-semibold border-b pb-2 mb-4">Historical Notes</h3>
                    <div className="space-y-2">
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Add a new note..."
                            className="form-input w-full h-20"
                        />
                        <button type="button" onClick={handleAddNote} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded w-full">
                            Add Note
                        </button>
                    </div>
                    <div className="mt-4 max-h-60 overflow-y-auto space-y-3 bg-gray-50 p-3 rounded-md">
                        {profile.notes && profile.notes.length > 0 ? (
                            profile.notes.map((n, index) => (
                                <div key={index} className="bg-white p-3 rounded shadow-sm">
                                    <p className="text-gray-800">{n.text}</p>
                                    <p className="text-xs text-gray-400 text-right mt-1">{new Date(n.date).toLocaleDateString()}</p>
                                </div>
                            ))
                        ) : (
                            <p className="text-gray-500 text-center py-4">No notes yet.</p>
                        )}
                    </div>
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                     <button type="button" onClick={() => navigateTo('playerRoster')} className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded">Cancel</button>
                    <button type="submit" className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">{isEditing ? 'Update' : 'Save'} Profile</button>
                </div>
            </form>
        </div>
    );
};


const NewMatchSetup = ({ userId, navigateTo, showNotification }) => {
    const [matchType, setMatchType] = useState('singles');
    const [players, setPlayers] = useState({ team1: [null], team2: [null] });
    const [roster, setRoster] = useState([]);
    const [setFormat, setSetFormat] = useState('regular'); 
    const [adScoring, setAdScoring] = useState(true);
    const [superTiebreak, setSuperTiebreak] = useState('none');
    const [isPrivate, setIsPrivate] = useState(true);
    const [tossWinner, setTossWinner] = useState('team1');
    const [notes, setNotes] = useState('');
    const [details, setDetails] = useState({
        tournament: '', facility: '', city: '', state: '', country: 'United States',
        surface: 'Hard', division: 'G10'
    });
    const [countrySuggestions, setCountrySuggestions] = useState([]);
    const [showCountrySuggestions, setShowCountrySuggestions] = useState(false);
    
    const countries = ["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo, Democratic Republic of the","Congo, Republic of the","Costa Rica","Cote d'Ivoire","Croatia","Cuba","Cyprus","Czechia","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kosovo","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"];
    
    useEffect(() => {
        if (!userId) return;
        const q = query(collection(db, `artifacts/${appId}/users/${userId}/players`));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const playersData = [];
            querySnapshot.forEach((doc) => {
                playersData.push({ id: doc.id, ...doc.data() });
            });
            setRoster(playersData);
        });
        return () => unsubscribe();
    }, [userId]);

    const handlePlayerChange = (team, index, playerId) => {
        const newPlayers = { ...players };
        const selectedPlayer = roster.find(p => p.id === playerId) || null;
        newPlayers[team][index] = selectedPlayer;
        setPlayers(newPlayers);
    };

    const handleMatchTypeChange = (type) => {
        setMatchType(type);
        if (type === 'singles') {
            setPlayers({ team1: [players.team1[0]], team2: [players.team2[0]] });
        } else {
            setPlayers({ team1: [players.team1[0], null], team2: [players.team2[0], null] });
        }
    };
    
    const handleDetailsChange = (e) => {
        const { name, value } = e.target;
        setDetails(prev => ({ ...prev, [name]: value }));

        if (name === 'country') {
            if (value) {
                const filtered = countries.filter(c => c.toLowerCase().startsWith(value.toLowerCase()));
                setCountrySuggestions(filtered);
                setShowCountrySuggestions(true);
            } else {
                setShowCountrySuggestions(false);
            }
        }
    };

    const handleSuggestionClick = (field, value) => {
        setDetails(prev => ({ ...prev, [field]: value }));
        if (field === 'country') setShowCountrySuggestions(false);
    };

    const startMatch = async () => {
        const team1Players = players.team1.filter(p => p);
        const team2Players = players.team2.filter(p => p);

        if (team1Players.length === 0 || team2Players.length === 0) {
            showNotification("Please select at least one player for each team.", "error");
            return;
        }

        const getPlayerNames = (team) => team.map(p => `${p.firstName} ${p.lastName}`);
        const now = new Date().toISOString();

        const matchData = {
            ownerId: userId,
            type: matchType,
            players: { team1: getPlayerNames(team1Players), team2: getPlayerNames(team2Players) },
            playerIds: { team1: team1Players.map(p => p.id), team2: team2Players.map(p => p.id) },
            score: {
                team1: { sets: 0, games: 0, points: '0', tiebreak: 0 },
                team2: { sets: 0, games: 0, points: '0', tiebreak: 0 },
                mode: 'regular',
            },
            format: {
                setFormat, adScoring, superTiebreak,
                setsToWin: setFormat === 'pro' ? 1 : 2,
            },
            details,
            notes,
            sets: [],
            games: [],
            pointHistory: [],
            startTime: now,
            endTime: null,
            currentPointStartTime: now,
            currentGameStartTime: now,
            currentSetStartTime: now,
            server: { team: tossWinner === 'team1' ? 1 : 2, playerIndex: 0 },
            status: 'ongoing',
            createdAt: now,
            isPrivate: isPrivate,
            stats: {
                team1: { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, forcedErrors: 0, breakPointsWon: 0, breakPointsSaved: 0, breakPointOpportunities: 0 },
                team2: { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, forcedErrors: 0, breakPointsWon: 0, breakPointsSaved: 0, breakPointOpportunities: 0 },
            }
        };

        try {
            const docRef = await addDoc(collection(db, `artifacts/${appId}/users/${userId}/matches`), matchData);
            navigateTo('matchTracker', docRef.id);
        } catch (error) {
            console.error("Error starting match:", error);
            showNotification("Could not start the match. Please try again.", "error");
        }
    };
    
    const PlayerSelect = ({ value, onChange, team, index, availablePlayers }) => (
        <select value={value ? value.id : ''} onChange={(e) => onChange(team, index, e.target.value)} className="w-full p-2 border rounded mb-2 form-input">
            <option value="">-- Select Player --</option>
            {availablePlayers.map(p => <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>)}
        </select>
    );

    const team2PlayerIds = players.team2.filter(p => p).map(p => p.id);
    const team1PlayerIds = players.team1.filter(p => p).map(p => p.id);
    const availableForTeam1 = roster.filter(p => !team2PlayerIds.includes(p.id));
    const availableForTeam2 = roster.filter(p => !team1PlayerIds.includes(p.id));

    return (
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-lg">
            <h2 className="text-3xl font-bold mb-6 text-center text-gray-800">New Match Setup</h2>
            
            <div className="mb-6">
                <h3 className="text-xl font-semibold mb-3">Match Type</h3>
                <div className="flex space-x-4">
                    <button onClick={() => handleMatchTypeChange('singles')} className={`flex-1 py-2 px-4 rounded-lg transition ${matchType === 'singles' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200'}`}>Singles</button>
                    <button onClick={() => handleMatchTypeChange('doubles')} disabled={true} className={`flex-1 py-2 px-4 rounded-lg transition ${matchType === 'doubles' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200'}`}>Doubles</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
                <div>
                    <h3 className="text-xl font-semibold mb-3">Team 1</h3>
                    <PlayerSelect value={players.team1[0]} onChange={handlePlayerChange} team="team1" index={0} availablePlayers={availableForTeam1} />
                    {matchType === 'doubles' && <PlayerSelect value={players.team1[1]} onChange={handlePlayerChange} team="team1" index={1} availablePlayers={availableForTeam1.filter(p => p.id !== players.team1[0]?.id)} />}
                </div>
                <div>
                    <h3 className="text-xl font-semibold mb-3">Team 2</h3>
                    <PlayerSelect value={players.team2[0]} onChange={handlePlayerChange} team="team2" index={0} availablePlayers={availableForTeam2} />
                    {matchType === 'doubles' && <PlayerSelect value={players.team2[1]} onChange={handlePlayerChange} team="team2" index={1} availablePlayers={availableForTeam2.filter(p => p.id !== players.team2[0]?.id)} />}
                </div>
            </div>
            
            {/* Coin Toss */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <h3 className="text-xl font-semibold mb-3 text-center">Who Won the Toss?</h3>
                <p className="text-center text-sm text-gray-500 mb-3">(The winner of the toss will serve first)</p>
                <div className="flex space-x-4">
                    <button 
                        onClick={() => setTossWinner('team1')} 
                        className={`flex-1 py-2 px-4 rounded-lg transition text-center truncate ${tossWinner === 'team1' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200'}`}
                        disabled={!players.team1[0]}
                    >
                        {players.team1[0] ? players.team1.filter(p=>p).map(p => `${p.firstName} ${p.lastName}`).join(' & ') : 'Team 1'}
                    </button>
                    <button 
                        onClick={() => setTossWinner('team2')} 
                        className={`flex-1 py-2 px-4 rounded-lg transition text-center truncate ${tossWinner === 'team2' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200'}`}
                        disabled={!players.team2[0]}
                    >
                        {players.team2[0] ? players.team2.filter(p=>p).map(p => `${p.firstName} ${p.lastName}`).join(' & ') : 'Team 2'}
                    </button>
                </div>
            </div>

            {/* Match Format Options */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <h3 className="text-xl font-semibold mb-4 text-center">Match Format</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-bold mb-1">Set Format</label>
                        <select value={setFormat} onChange={(e) => setSetFormat(e.target.value)} className="form-input w-full">
                            <option value="regular">Regular Set (to 6 games)</option>
                            <option value="short">Short Set (to 4 games)</option>
                            <option value="pro">Pro Set (to 8 games)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-bold mb-1">3rd Set Tie-break</label>
                        <select value={superTiebreak} onChange={(e) => setSuperTiebreak(e.target.value)} className="form-input w-full">
                            <option value="none">Play Full 3rd Set</option>
                            <option value="7">Super Tie-break to 7</option>
                            <option value="10">Super Tie-break to 10</option>
                        </select>
                    </div>
                    <div className="md:col-span-2 flex items-center justify-center space-x-3 mt-2">
                        <label htmlFor="adScoringToggle" className="font-bold">No-Ad</label>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" id="adScoringToggle" className="sr-only peer" checked={adScoring} onChange={() => setAdScoring(!adScoring)} />
                            <div className="w-11 h-6 bg-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                        </label>
                        <label htmlFor="adScoringToggle" className="font-bold">Ad Scoring</label>
                    </div>
                </div>
            </div>
            
            {/* Match Details Options */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <h3 className="text-xl font-semibold mb-4 text-center">Match Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input name="tournament" value={details.tournament} onChange={handleDetailsChange} placeholder="Tournament Name" className="form-input" />
                    <input name="facility" value={details.facility} onChange={handleDetailsChange} placeholder="Facility" className="form-input" />
                    <div className="relative">
                        <input name="country" value={details.country} onChange={handleDetailsChange} placeholder="Country" className="form-input w-full" onBlur={() => setTimeout(() => setShowCountrySuggestions(false), 100)} />
                        {showCountrySuggestions && countrySuggestions.length > 0 && (
                            <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md mt-1 max-h-40 overflow-y-auto">
                                {countrySuggestions.map(c => <li key={c} className="px-4 py-2 hover:bg-gray-100 cursor-pointer" onMouseDown={() => handleSuggestionClick('country', c)}>{c}</li>)}
                            </ul>
                        )}
                    </div>
                    <input name="state" value={details.state} onChange={handleDetailsChange} placeholder="State" className="form-input" />
                    <input name="city" value={details.city} onChange={handleDetailsChange} placeholder="City" className="form-input" />
                    <div>
                        <label className="block text-sm font-bold mb-1">Surface</label>
                        <select name="surface" value={details.surface} onChange={handleDetailsChange} className="form-input w-full">
                            <option>Hard</option><option>Indoor Hard</option><option>Clay</option>
                            <option>Indoor Clay</option><option>Grass</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-bold mb-1">Division</label>
                        <select name="division" value={details.division} onChange={handleDetailsChange} className="form-input w-full">
                            <option>G10</option><option>G12</option><option>G14</option><option>G16</option><option>G18</option>
                            <option>B10</option><option>B12</option><option>B14</option><option>B16</option><option>B18</option>
                        </select>
                    </div>
                </div>
            </div>

             {/* Match Notes */}
            <div className="bg-gray-100 p-4 rounded-lg mb-6">
                <h3 className="text-xl font-semibold mb-4 text-center">Match Notes</h3>
                <textarea 
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter any pre-match notes, strategies, or observations..."
                    className="form-input w-full h-24"
                />
            </div>


            <div className="mb-6 flex items-center justify-center">
                <label className="flex items-center cursor-pointer">
                    <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} className="form-checkbox h-5 w-5 text-green-600"/>
                    <span className="ml-2 text-gray-700">Make this match private</span>
                </label>
            </div>

            <button onClick={startMatch} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg text-xl transition-transform transform hover:scale-105">
                Start Match
            </button>
        </div>
    );
};


const MatchTracker = ({ userId, matchId, navigateTo }) => {
    const [match, setMatch] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const matchRef = useCallback(() => doc(db, `artifacts/${appId}/users/${userId}/matches/${matchId}`), [userId, matchId]);

    useEffect(() => {
        const unsubscribe = onSnapshot(matchRef(), (docSnap) => {
            if (docSnap.exists()) {
                setMatch({ id: docSnap.id, ...docSnap.data() });
            } else {
                setMatch(null);
            }
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [matchRef]);

    const _calculateScoreUpdate = (matchState, scoringTeamKey, eventCode = 'PW') => {
        const opponentTeamKey = scoringTeamKey === 'team1' ? 'team2' : 'team1';
        const { score, format, server } = matchState;
        const now = new Date().toISOString();

        // Determine serving and receiving teams
        const servingTeamKey = `team${server.team}`;
        const receivingTeamKey = servingTeamKey === 'team1' ? 'team2' : 'team1';

        // Check for break point opportunity before updating score
        const serverScore = score[servingTeamKey].points;
        const receiverScore = score[receivingTeamKey].points;
        let isBreakPoint = false;

        if (format.adScoring) {
            if ((receiverScore === '40' && ['0', '15', '30'].includes(serverScore)) || (receiverScore === 'AD' && serverScore === '40')) {
                isBreakPoint = true;
            }
        } else { // No-Ad scoring
            if (receiverScore === '40' && ['0', '15', '30', '40'].includes(serverScore)) {
                isBreakPoint = true;
            }
        }
        
        let finalEventCode = eventCode;
        if (isBreakPoint) {
            matchState.stats[receivingTeamKey].breakPointOpportunities += 1;
            if (scoringTeamKey === receivingTeamKey) { // Receiver won the point
                matchState.stats[receivingTeamKey].breakPointsWon += 1;
                finalEventCode = 'BW';
            } else { // Server won the point
                matchState.stats[servingTeamKey].breakPointsSaved += 1;
                finalEventCode = 'BS';
            }
        }
        
        // Log point end time
        matchState.pointHistory.push({
            startTime: matchState.currentPointStartTime,
            endTime: now,
            winner: scoringTeamKey,
            code: finalEventCode,
            scoreBefore: `${score.team1.points}-${score.team2.points}`,
            server: server.team
        });
        matchState.currentPointStartTime = now;


        if (score.mode === 'tiebreak' || score.mode === 'superTiebreak') {
            score[scoringTeamKey].tiebreak += 1;
            const tiebreakPointsToWin = score.mode === 'superTiebreak' ? parseInt(format.superTiebreak) : 7;
            if (score[scoringTeamKey].tiebreak >= tiebreakPointsToWin && score[scoringTeamKey].tiebreak - score[opponentTeamKey].tiebreak >= 2) {
                score[scoringTeamKey].games += 1;
                handleSetWin(matchState, scoringTeamKey);
            }
        } else {
            const pointSequence = ['0', '15', '30', '40', 'AD'];
            const winnerKey = scoringTeamKey;
            const loserKey = opponentTeamKey;

            const winnerScore = score[winnerKey].points;
            const loserScore = score[loserKey].points;

            if (format.adScoring) {
                if (winnerScore === 'AD') {
                    handleGameWin(matchState, winnerKey);
                } else if (winnerScore === '40' && loserScore === 'AD') {
                    score[winnerKey].points = '40';
                    score[loserKey].points = '40';
                } else if (winnerScore === '40' && loserScore === '40') {
                    score[winnerKey].points = 'AD';
                } else if (winnerScore === '40') {
                    handleGameWin(matchState, winnerKey);
                } else {
                    const currentIndex = pointSequence.indexOf(winnerScore);
                    score[winnerKey].points = pointSequence[currentIndex + 1];
                }
            } else { // No-Ad Scoring
                if (winnerScore === '40') {
                    handleGameWin(matchState, winnerKey);
                } else {
                    const currentIndex = pointSequence.indexOf(winnerScore);
                    score[winnerKey].points = pointSequence[currentIndex + 1];
                }
            }
        }
        return matchState;
    };

    const handleGameWin = (matchState, winningTeamKey) => {
        const now = new Date().toISOString();
        matchState.games.push({
            startTime: matchState.currentGameStartTime,
            endTime: now,
            winner: winningTeamKey,
        });
        matchState.currentGameStartTime = now;
        
        matchState.pointHistory.push({
            type: 'gameEnd',
            winner: winningTeamKey,
            gameScore: `${matchState.score[winningTeamKey].games + 1}-${matchState.score[winningTeamKey === 'team1' ? 'team2' : 'team1'].games}`
        });

        matchState.score[winningTeamKey].games += 1;
        matchState.score.team1.points = '0';
        matchState.score.team2.points = '0';
        matchState.server.team = matchState.server.team === 1 ? 2 : 1;
        const { score, format } = matchState;
        const opponentTeamKey = winningTeamKey === 'team1' ? 'team2' : 'team1';
        const gamesToWinSet = format.setFormat === 'short' ? 4 : (format.setFormat === 'pro' ? 8 : 6);
        
        //if(format.setFormat === 'regular' || format.setFormat === 'pro')  {const tiebreakAt = gamesToWinSet;}
        //else {const tiebreakAt = gamesToWinSet -1;}
        const tiebreakAt = gamesToWinSet;

        if (score.team1.games === tiebreakAt && score.team2.games === tiebreakAt) {
            matchState.score.mode = 'tiebreak';
            return;
        }
        if (score[winningTeamKey].games >= gamesToWinSet && score[winningTeamKey].games - score[opponentTeamKey].games >= 2) {
            handleSetWin(matchState, winningTeamKey);
        }
    };

    const handleSetWin = (matchState, winningTeamKey) => {
        const now = new Date().toISOString();
        matchState.score[winningTeamKey].sets += 1;
        const setScore = { 
            team1: matchState.score.team1.games, 
            team2: matchState.score.team2.games,
            mode: matchState.score.mode,
            startTime: matchState.currentSetStartTime,
            endTime: now
        };
        
        matchState.pointHistory.push({
            type: 'setEnd',
            winner: winningTeamKey,
            setScore: `${matchState.score[winningTeamKey].sets}-${matchState.score[winningTeamKey === 'team1' ? 'team2' : 'team1'].sets}`
        });
    
        if (matchState.score.mode === 'tiebreak' || matchState.score.mode === 'superTiebreak') {
            setScore.tiebreak = {
                team1: matchState.score.team1.tiebreak,
                team2: matchState.score.team2.tiebreak,
            };
            if (matchState.score.mode === 'superTiebreak') {
                setScore.team1 = winningTeamKey === 'team1' ? 1 : 0;
                setScore.team2 = winningTeamKey === 'team1' ? 0 : 1;
            }
        }
        
        matchState.sets.push(setScore);
        matchState.currentSetStartTime = now;

        matchState.score.team1.games = 0;
        matchState.score.team2.games = 0;
        matchState.score.team1.tiebreak = 0;
        matchState.score.team2.tiebreak = 0;
        matchState.score.mode = 'regular';
        const { score, format } = matchState;

        if (score[winningTeamKey].sets >= format.setsToWin) {
            matchState.status = 'completed';
            matchState.winner = winningTeamKey;
            matchState.endTime = now;
            return;
        }
        if (format.superTiebreak !== 'none' && score.team1.sets === 1 && score.team2.sets === 1) {
            matchState.score.mode = 'superTiebreak';
        }
    };

    const updateScore = (scoringTeamKey) => {
        if (match.status === 'completed') return;
        let newMatch = JSON.parse(JSON.stringify(match));
        newMatch = _calculateScoreUpdate(newMatch, scoringTeamKey, 'PW');
        updateMatchInDb(newMatch);
    };

    const updateStat = (teamKey, statKey, eventCode) => {
        if (match.status === 'completed') return;
        let newMatch = JSON.parse(JSON.stringify(match));
        
        if (!newMatch.stats[teamKey][statKey]) {
            newMatch.stats[teamKey][statKey] = 0;
        }
        newMatch.stats[teamKey][statKey] += 1;

        const opponentTeamKey = teamKey === 'team1' ? 'team2' : 'team1';

        if (statKey === 'aces' || statKey === 'winners' || statKey === 'forcedErrors') {
            newMatch = _calculateScoreUpdate(newMatch, teamKey, eventCode);
        } else if (statKey === 'doubleFaults' || statKey === 'unforcedErrors') {
            newMatch = _calculateScoreUpdate(newMatch, opponentTeamKey, eventCode);
        }
        
        updateMatchInDb(newMatch);
    };

    const updateMatchInDb = async (updatedMatch) => {
        try {
            await setDoc(matchRef(), updatedMatch);
            if(updatedMatch.status === 'completed' && !updatedMatch.isPrivate) {
                await publishToWall(updatedMatch);
            }
        } catch (error) {
            console.error("Error updating match:", error);
        }
    };
    
    const publishToWall = async (completedMatch) => {
        const wallPost = {
            ...completedMatch
        };
        try {
            await addDoc(collection(db, `artifacts/${appId}/public/data/wall`), wallPost);
        } catch(error) {
            console.error("Error publishing to wall:", error);
        }
    };

    if (isLoading) return <div className="text-center p-8">Loading match...</div>;
    if (!match) return <div className="text-center p-8">Match not found.</div>;
    if (match.status === 'completed') {
        return <MatchStats userId={userId} matchId={matchId} navigateTo={navigateTo} preloadedMatch={match}/>
    }

    const { score } = match;
    const isTiebreak = score.mode === 'tiebreak' || score.mode === 'superTiebreak';

    return (
        <div className="max-w-4xl mx-auto bg-white p-4 sm:p-6 lg:p-8 rounded-lg shadow-2xl border-t-8 border-green-600">
            <h2 className="text-2xl sm:text-3xl font-bold mb-1 text-center">Live Match</h2>
            <p className="text-center text-gray-500 mb-4">{isTiebreak ? `${score.mode.replace('super', 'Super ')} in Progress` : 'Playing Regular Game'}</p>
            
            <div className="bg-gray-800 text-white rounded-lg p-4 mb-6">
                <table className="w-full text-center">
                    <thead>
                        <tr className="border-b border-gray-600">
                            <th className="text-left font-bold p-2">Player</th>
                            {match.sets.map((_, index) => (
                                <th key={index} className="font-bold p-2">Set {index + 1}</th>
                            ))}
                            <th className="font-bold p-2">Games</th>
                            <th className="font-bold p-2">Sets</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td className="text-left p-2 flex items-center">
                                {match.server.team === 1 && !isTiebreak && <TennisBallIcon />}
                                <span className="ml-2">{match.players.team1.join(' & ')}</span>
                            </td>
                            {match.sets.map((set, index) => (
                                <td key={index} className="p-2">
                                    {set.team1}
                                    {set.tiebreak && set.team1 > set.team2 && <sup className="text-xs ml-1">{set.tiebreak.team2}</sup>}
                                </td>
                            ))}
                            <td className="p-2">{score.team1.games}</td>
                            <td className="p-2 font-bold">{score.team1.sets}</td>
                        </tr>
                        <tr>
                            <td className="text-left p-2 flex items-center">
                               {match.server.team === 2 && !isTiebreak && <TennisBallIcon />}
                               <span className="ml-2">{match.players.team2.join(' & ')}</span>
                            </td>
                             {match.sets.map((set, index) => (
                                <td key={index} className="p-2">
                                    {set.team2}
                                    {set.tiebreak && set.team2 > set.team1 && <sup className="text-xs ml-1">{set.tiebreak.team1}</sup>}
                                </td>
                            ))}
                            <td className="p-2">{score.team2.games}</td>
                            <td className="p-2 font-bold">{score.team2.sets}</td>
                        </tr>
                    </tbody>
                </table>
                <div className="mt-4 pt-4 border-t border-gray-600 text-center">
                    <p className="text-sm uppercase text-gray-400">{isTiebreak ? 'Tie-break Score' : 'Current Game'}</p>
                    <p className="text-4xl font-mono tracking-widest">
                        {isTiebreak ? `${score.team1.tiebreak} - ${score.team2.tiebreak}` : `${score.team1.points} - ${score.team2.points}`}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <button onClick={() => updateScore('team1')} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 px-4 rounded-lg text-lg transition">Point to {match.players.team1[0]}</button>
                <button onClick={() => updateScore('team2')} className="bg-red-500 hover:bg-red-600 text-white font-bold py-4 px-4 rounded-lg text-lg transition">Point to {match.players.team2[0]}</button>
            </div>

            <div className="bg-gray-100 p-4 rounded-lg">
                <h3 className="text-xl font-semibold mb-4 text-center">Track Stats</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <h4 className="font-bold mb-2">{match.players.team1.join(' & ')}</h4>
                        {match.server.team === 1 && (
                            <>
                                <button onClick={() => updateStat('team1', 'aces', 'AA')} className="stat-btn bg-green-200">Ace ({match.stats.team1.aces || 0})</button>
                                <button onClick={() => updateStat('team1', 'doubleFaults', 'DF')} className="stat-btn bg-yellow-200">Double Fault ({match.stats.team1.doubleFaults || 0})</button>
                            </>
                        )}
                        <button onClick={() => updateStat('team1', 'winners', 'WW')} className="stat-btn bg-blue-200">Winner ({match.stats.team1.winners || 0})</button>
                        <button onClick={() => updateStat('team1', 'forcedErrors', 'FE')} className="stat-btn bg-indigo-200">Forced Error ({match.stats.team1.forcedErrors || 0})</button>
                        <button onClick={() => updateStat('team1', 'unforcedErrors', 'UE')} className="stat-btn bg-red-200">Unforced Error ({match.stats.team1.unforcedErrors || 0})</button>
                    </div>
                    <div>
                        <h4 className="font-bold mb-2">{match.players.team2.join(' & ')}</h4>
                        {match.server.team === 2 && (
                            <>
                                <button onClick={() => updateStat('team2', 'aces', 'AA')} className="stat-btn bg-green-200">Ace ({match.stats.team2.aces || 0})</button>
                                <button onClick={() => updateStat('team2', 'doubleFaults', 'DF')} className="stat-btn bg-yellow-200">Double Fault ({match.stats.team2.doubleFaults || 0})</button>
                            </>
                        )}
                        <button onClick={() => updateStat('team2', 'winners', 'WW')} className="stat-btn bg-blue-200">Winner ({match.stats.team2.winners || 0})</button>
                        <button onClick={() => updateStat('team2', 'forcedErrors', 'FE')} className="stat-btn bg-indigo-200">Forced Error ({match.stats.team2.forcedErrors || 0})</button>
                        <button onClick={() => updateStat('team2', 'unforcedErrors', 'UE')} className="stat-btn bg-red-200">Unforced Error ({match.stats.team2.unforcedErrors || 0})</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const MatchHistory = ({ userId, navigateTo, promptDelete, promptShare, promptUpdate }) => {
    const [matches, setMatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [lastVisible, setLastVisible] = useState(null);
    const [firstVisible, setFirstVisible] = useState(null);
    const [isLastPage, setIsLastPage] = useState(false);
    const [page, setPage] = useState(1);
    const [visibleProgressMatchId, setVisibleProgressMatchId] = useState(null);

    const fetchMatches = useCallback(async (direction = 'initial') => {
        setIsLoading(true);
        const matchesCollection = collection(db, `artifacts/${appId}/users/${userId}/matches`);
        let q;

        if (direction === 'next' && lastVisible) {
            q = query(matchesCollection, orderBy('createdAt', 'desc'), startAfter(lastVisible), limit(10));
        } else if (direction === 'prev' && firstVisible) {
            q = query(matchesCollection, orderBy('createdAt', 'desc'), endBefore(firstVisible), limitToLast(10));
        } else {
            q = query(matchesCollection, orderBy('createdAt', 'desc'), limit(10));
        }

        const documentSnapshots = await getDocs(q);
        
        const matchesData = [];
        documentSnapshots.forEach((doc) => {
            matchesData.push({ id: doc.id, ...doc.data() });
        });

        if (matchesData.length > 0) {
            setLastVisible(documentSnapshots.docs[documentSnapshots.docs.length - 1]);
            setFirstVisible(documentSnapshots.docs[0]);
            setMatches(matchesData);
        } else if (direction === 'next') {
            setIsLastPage(true);
        }
        
        if (direction === 'initial') {
            setIsLastPage(documentSnapshots.docs.length < 10);
        }
        
        setIsLoading(false);
    }, [userId, lastVisible, firstVisible]);

    useEffect(() => {
        if (userId) {
            fetchMatches('initial');
        } else {
            setIsLoading(false);
        }
    }, [userId]);
    
    const handleNextPage = () => {
        setPage(p => p + 1);
        fetchMatches('next');
    };

    const handlePrevPage = () => {
        setPage(p => p - 1);
        fetchMatches('prev');
    };


    if (isLoading) {
        return (
            <div className="max-w-4xl mx-auto">
                <h2 className="text-3xl font-bold mb-6 text-center">Match History</h2>
                <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                        <div key={i} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center animate-pulse">
                            <div className="w-full">
                                <div className="h-6 bg-gray-300 rounded w-3/4 mb-2"></div>
                                <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                            </div>
                            <div className="h-10 w-28 bg-gray-300 rounded"></div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (matches.length === 0 && page === 1) return <div className="text-center p-8">No matches played yet. Go start one!</div>;

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center">Match History</h2>
            <div className="space-y-4">
                {matches.map(match => (
                    <div key={match.id}>
                        <div className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center relative">
                            <div>
                                <p className="font-bold text-lg">{match.players.team1.join(' & ')} vs {match.players.team2.join(' & ')}</p>
                                <p className="text-sm text-gray-500">
                                    {new Date(match.createdAt).toLocaleDateString()}
                                    {match.details?.tournament && ` - ${match.details.tournament}`}
                                </p>
                                <p className={`text-sm font-semibold ${match.status === 'completed' ? 'text-green-600' : 'text-yellow-600'}`}>
                                    {match.status === 'completed' ? `Winner: ${match.players[match.winner].join(' & ')}` : 'Status: Ongoing'}
                                </p>
                                 {match.details?.surface && <p className="text-xs text-gray-400 mt-1">Surface: {match.details.surface}</p>}
                                 <p className="text-xs text-gray-400 mt-1">Match ID: {match.id}</p>
                            </div>
                            <div className="flex items-center space-x-2">
                                {match.status === 'completed' ? (
                                    <button onClick={() => navigateTo('matchStats', { matchId: match.id, ownerId: userId })} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                                        View Stats
                                    </button>
                                ) : (
                                    <>
                                    <button onClick={() => navigateTo('matchTracker', match.id)} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
                                        Resume Match
                                    </button>
                                    <button onClick={() => promptUpdate(match)} className="bg-yellow-500 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded">
                                        Update Score
                                    </button>
                                    </>
                                )}
                                <button onClick={() => setVisibleProgressMatchId(visibleProgressMatchId === match.id ? null : match.id)} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">
                                    Progress
                                </button>
                            </div>
                             <div className="absolute top-2 right-2 flex space-x-2">
                                <button onClick={() => promptShare(match)} className="text-gray-400 hover:text-teal-500 p-1 rounded-full focus:outline-none">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12s-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.368a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" /></svg>
                                </button>
                                <button onClick={() => promptDelete(match)} className="text-gray-400 hover:text-red-500 p-1 rounded-full focus:outline-none">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                            </div>
                        </div>
                        {visibleProgressMatchId === match.id && <MatchProgressView match={match} />}
                    </div>
                ))}
            </div>
            <div className="mt-6 flex justify-between">
                <button onClick={handlePrevPage} disabled={page <= 1} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded disabled:opacity-50">
                    Previous
                </button>
                <button onClick={handleNextPage} disabled={isLastPage} className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded disabled:opacity-50">
                    Next
                </button>
            </div>
        </div>
    );
};

const MatchProgressView = ({ match }) => {
    const getCodeDescription = (code) => {
        switch(code) {
            case 'PW': return 'Point Won';
            case 'FE': return 'Forced Error';
            case 'UE': return 'Unforced Error';
            case 'WW': return 'Winner';
            case 'AA': return 'Ace';
            case 'DF': return 'Double Fault';
            case 'BW': return 'Break Point Won';
            case 'BS': return 'Break Point Saved';
            default: return code;
        }
    };

    if (!match.pointHistory || !Array.isArray(match.pointHistory)) {
        return (
            <div className="bg-gray-100 p-4 mt-2 rounded-lg">
                <p className="text-center text-gray-500">Match progress data is not available for this match.</p>
            </div>
        );
    }

    return (
        <div className="bg-gray-100 p-4 mt-2 rounded-lg max-h-60 overflow-y-auto">
            <h4 className="font-bold text-lg mb-2">Match Progress</h4>
            <table className="w-full text-sm text-left">
                <thead className="bg-gray-200">
                    <tr>
                        <th className="p-2">Point</th>
                        <th className="p-2">Server</th>
                        <th className="p-2">Score Before</th>
                        <th className="p-2">Winner</th>
                        <th className="p-2">Reason</th>
                    </tr>
                </thead>
                <tbody>
                    {match.pointHistory.map((p, index) => {
                        if (p.type === 'gameEnd') {
                            return (
                                <tr key={index} className="bg-green-100 font-bold">
                                    <td colSpan="5" className="p-2 text-center text-green-800">
                                        Game: {match.players[p.winner].join(' & ')}. Set Score: {p.gameScore}
                                    </td>
                                </tr>
                            );
                        }
                        if (p.type === 'setEnd') {
                             return (
                                <tr key={index} className="bg-blue-100 font-extrabold">
                                    <td colSpan="5" className="p-2 text-center text-blue-800">
                                        Set won by {match.players[p.winner].join(' & ')}. Match Score: {p.setScore}
                                    </td>
                                </tr>
                            );
                        }
                        return (
                            <tr key={index} className="border-b">
                                <td className="p-2">{index + 1}</td>
                                <td className="p-2">{match.players[`team${p.server}`].join(' & ')}</td>
                                <td className="p-2">{p.scoreBefore}</td>
                                <td className="p-2">{match.players[p.winner].join(' & ')}</td>
                                <td className="p-2 font-semibold">{getCodeDescription(p.code)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const MatchStats = ({ userId, matchId, navigateTo, preloadedMatch, showNotification }) => {
    const [match, setMatch] = useState(preloadedMatch || null);
    const [isLoading, setIsLoading] = useState(!preloadedMatch);
    const [editableNotes, setEditableNotes] = useState('');
    const [showProgress, setShowProgress] = useState(false);
    
    useEffect(() => {
        const findAndFetchMatch = async () => {
            let matchData;
            if (preloadedMatch) {
                matchData = preloadedMatch;
            } else {
                if (!matchId || !userId) {
                    setIsLoading(false);
                    return;
                }
                const ownerId = matchId.ownerId || userId;
                const id = matchId.matchId || matchId;
                const matchRef = doc(db, `artifacts/${appId}/users/${ownerId}/matches/${id}`);
                try {
                    const docSnap = await getDoc(matchRef);
                    if (docSnap.exists()) {
                        matchData = { id: docSnap.id, ...docSnap.data() };
                    }
                } catch (error) {
                    console.error("Error fetching match stats:", error);
                }
            }
            
            if (matchData) {
                setMatch(matchData);
                setEditableNotes(matchData.notes || '');
            }
            setIsLoading(false);
        };
        findAndFetchMatch();
    }, [matchId, preloadedMatch, userId]);

    const handleUpdateNotes = async () => {
        if (!matchId || !userId) return;
        const ownerId = matchId.ownerId || userId;
        const id = matchId.matchId || matchId;
        const matchRef = doc(db, `artifacts/${appId}/users/${ownerId}/matches/${id}`);
        try {
            await updateDoc(matchRef, { notes: editableNotes });
            showNotification("Notes updated successfully!");
        } catch (error) {
            console.error("Error updating notes:", error);
            showNotification("Failed to update notes.", "error");
        }
    };

    if (isLoading) return <div>Loading stats...</div>;
    if (!match) return <div>Match not found.</div>;

    const { players, score, winner, stats, sets, details, startTime, endTime, pointHistory, games } = match;
    const winningTeam = players[winner];
    const losingTeamKey = winner === 'team1' ? 'team2' : 'team1';
    const losingTeam = players[losingTeamKey];

    const formatSetScores = (sets) => {
        if (!sets || sets.length === 0) return '';
        
        return sets.map(set => {
            const winnerScore = winner === 'team1' ? set.team1 : set.team2;
            const loserScore = winner === 'team1' ? set.team2 : set.team1;

            if (set.mode === 'superTiebreak') {
                 const winnerTiebreak = winner === 'team1' ? set.tiebreak.team1 : set.tiebreak.team2;
                 const loserTiebreak = winner === 'team1' ? set.tiebreak.team2 : set.tiebreak.team1;
                return `[${winnerTiebreak}-${loserTiebreak}]`;
            }
            if (set.mode === 'tiebreak') {
                const tiebreakLoserScore = Math.min(set.tiebreak.team1, set.tiebreak.team2);
                return `${winnerScore}-${loserScore}(${tiebreakLoserScore})`;
            }
            return `${winnerScore}-${loserScore}`;
        }).join(', ');
    };
    
    const calculateDuration = (start, end) => {
        if (!start || !end) return 0;
        return (new Date(end) - new Date(start)) / 1000; // in seconds
    };

    const totalMatchTime = calculateDuration(startTime, endTime);
    
    const pointDurations = pointHistory?.map(p => calculateDuration(p.startTime, p.endTime)) || [];
    const gameDurations = games?.map(g => calculateDuration(g.startTime, g.endTime)) || [];

    const avgPointTime = pointDurations.length ? (pointDurations.reduce((a, b) => a + b, 0) / pointDurations.length).toFixed(1) : 0;
    const avgGameTime = gameDurations.length ? (gameDurations.reduce((a, b) => a + b, 0) / gameDurations.length).toFixed(1) : 0;
    
    const longestPoint = pointDurations.length ? Math.max(...pointDurations).toFixed(1) : 0;
    const shortestPoint = pointDurations.length ? Math.min(...pointDurations.filter(d => d > 0)).toFixed(1) : 0;
    
    const longestGame = gameDurations.length ? Math.max(...gameDurations).toFixed(1) : 0;
    const shortestGame = gameDurations.length ? Math.min(...gameDurations.filter(d => d > 0)).toFixed(1) : 0;


    return (
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-xl">
            <div className="text-center border-b pb-4 mb-4">
                <h2 className="text-3xl font-bold mb-4">Match Result</h2>
                <div className="flex flex-col sm:flex-row justify-center items-center sm:space-x-6 space-y-2 sm:space-y-0 text-sm text-gray-600">
                    <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        <div>
                            <p className="font-semibold">Start Time</p>
                            <p>{new Date(startTime).toLocaleString()}</p>
                        </div>
                    </div>
                     <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1v12z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 21v-6" /></svg>
                        <div>
                            <p className="font-semibold">End Time</p>
                            <p>{endTime ? new Date(endTime).toLocaleString() : 'N/A'}</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <div>
                            <p className="font-semibold">Total Time</p>
                            <p>{totalMatchTime ? `${Math.floor(totalMatchTime / 60)}m ${Math.floor(totalMatchTime % 60)}s` : 'N/A'}</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div className="text-center mb-8">
                <p className="text-lg">Winner</p>
                <p className="text-4xl font-bold text-green-600">{winningTeam.join(' & ')}</p>
                <p className="text-xl mt-2">defeated</p>
                <p className="text-2xl font-semibold text-gray-700">{losingTeam.join(' & ')}</p>
            </div>
            <div className="bg-gray-800 text-white rounded-lg p-4 mb-8 text-center">
                <h3 className="text-xl font-bold mb-2">Final Score</h3>
                <div className="flex justify-center items-center space-x-4 text-2xl">
                    {winner === 'team1' ? (
                        <>
                            <span>{score.team1.sets}</span>
                            <span>-</span>
                            <span>{score.team2.sets}</span>
                        </>
                    ) : (
                        <>
                            <span>{score.team2.sets}</span>
                            <span>-</span>
                            <span>{score.team1.sets}</span>
                        </>
                    )}
                </div>
                 <div className="text-sm text-gray-400 mt-2">
                    Set Scores: {formatSetScores(sets)}
                </div>
            </div>
            <h3 className="text-2xl font-bold mb-4 text-center">Match Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <StatCard teamName={players.team1.join(' & ')} teamStats={stats.team1} opponentOpportunities={stats.team2.breakPointOpportunities} />
                <StatCard teamName={players.team2.join(' & ')} teamStats={stats.team2} opponentOpportunities={stats.team1.breakPointOpportunities} />
            </div>
            
            <div className="bg-gray-100 p-6 rounded-lg border mt-8">
                <h3 className="text-2xl font-bold mb-4 text-center">Time Statistics</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-center">
                    <div><p className="font-bold text-xl">{avgPointTime}s</p><p className="text-sm text-gray-600">Avg. Point</p></div>
                    <div><p className="font-bold text-xl">{avgGameTime}s</p><p className="text-sm text-gray-600">Avg. Game</p></div>
                    <div><p className="font-bold text-xl">{longestPoint}s</p><p className="text-sm text-gray-600">Longest Point</p></div>
                    <div><p className="font-bold text-xl">{longestGame}s</p><p className="text-sm text-gray-600">Longest Game</p></div>
                    {sets.map((set, index) => {
                        const duration = calculateDuration(set.startTime, set.endTime);
                        return (
                            <div key={index}>
                                <p className="font-bold text-xl">{duration ? `${Math.floor(duration / 60)}m ${Math.floor(duration % 60)}s` : 'N/A'}</p>
                                <p className="text-sm text-gray-600">Set {index + 1}</p>
                            </div>
                        );
                    })}
                </div>
            </div>


            {details && (
                <div className="bg-gray-100 p-6 rounded-lg border mt-8">
                    <h3 className="text-2xl font-bold mb-4 text-center">Match Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-lg">
                        <p><strong>Tournament:</strong> {details.tournament || 'N/A'}</p>
                        <p><strong>Location:</strong> {details.facility || 'N/A'}</p>
                        <p><strong>City:</strong> {details.city || 'N/A'}</p>
                        <p><strong>State:</strong> {details.state || 'N/A'}</p>
                        <p><strong>Surface:</strong> {details.surface || 'N/A'}</p>
                        <p><strong>Division:</strong> {details.division || 'N/A'}</p>
                    </div>
                </div>
            )}
            
            <div className="bg-gray-100 p-6 rounded-lg border mt-8">
                <h3 className="text-2xl font-bold mb-4 text-center">Match Notes</h3>
                <textarea 
                    value={editableNotes}
                    onChange={(e) => setEditableNotes(e.target.value)}
                    placeholder="Add or edit match notes..."
                    className="form-input w-full h-24"
                />
                <button onClick={handleUpdateNotes} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded w-full mt-2">
                    Update Notes
                </button>
            </div>

            <div className="text-center mt-8">
                <button onClick={() => setShowProgress(!showProgress)} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-6 rounded mr-4">
                    {showProgress ? 'Hide' : 'View'} Progress
                </button>
                <button onClick={() => navigateTo('home')} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-6 rounded">
                    Back to Home
                </button>
            </div>
            {showProgress && <MatchProgressView match={match} />}
        </div>
    );
};

const StatCard = ({ teamName, teamStats, opponentOpportunities }) => (
    <div className="bg-gray-50 p-6 rounded-lg border">
        <h4 className="text-xl font-bold mb-4 text-center">{teamName}</h4>
        <div className="space-y-3">
            <div className="flex justify-between"><span>Aces:</span> <span className="font-semibold">{teamStats.aces || 0}</span></div>
            <div className="flex justify-between"><span>Double Faults:</span> <span className="font-semibold">{teamStats.doubleFaults || 0}</span></div>
            <div className="flex justify-between"><span>Winners:</span> <span className="font-semibold">{teamStats.winners || 0}</span></div>
            <div className="flex justify-between"><span>Forced Errors:</span> <span className="font-semibold">{teamStats.forcedErrors || 0}</span></div>
            <div className="flex justify-between"><span>Unforced Errors:</span> <span className="font-semibold">{teamStats.unforcedErrors || 0}</span></div>
            <div className="flex justify-between"><span>Break Points Won:</span> <span className="font-semibold">{teamStats.breakPointsWon || 0} / {teamStats.breakPointOpportunities || 0}</span></div>
            <div className="flex justify-between"><span>Break Points Saved:</span> <span className="font-semibold">{teamStats.breakPointsSaved || 0} / {opponentOpportunities || 0}</span></div>
        </div>
    </div>
);

const TennisWall = ({ navigateTo, user }) => {
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [visibleProgressMatchId, setVisibleProgressMatchId] = useState(null);

    useEffect(() => {
        const fetchWallData = async () => {
            setIsLoading(true);
            
            const publicQuery = query(collection(db, `artifacts/${appId}/public/data/wall`), orderBy('createdAt', 'desc'));
            const publicPromise = getDocs(publicQuery);

            const promises = [publicPromise];

            if (user?.email) {
                const sharedQuery = query(collection(db, `artifacts/${appId}/public/data/sharedMatches`), where("sharedWithEmail", "==", user.email), orderBy('createdAt', 'desc'));
                promises.push(getDocs(sharedQuery));
            }

            const snapshots = await Promise.all(promises);
            
            let allPosts = [];
            snapshots.forEach(snapshot => {
                snapshot.forEach(doc => {
                    allPosts.push({ id: doc.id, ...doc.data() });
                });
            });

            allPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            
            setPosts(allPosts);
            setIsLoading(false);
        };
        
        fetchWallData();
    }, [user]);

    if (isLoading) return <div>Loading Tennis Wall...</div>;
    if (posts.length === 0) return <div className="text-center p-8">The Tennis Wall is empty. You can view the public & shared matches here.</div>;

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center">Tennis Wall</h2>
            <p className="text-center text-gray-600 mb-8">Public and shared match results from the community.</p>
            <div className="space-y-4">
                {posts.map(post => (
                     <div key={post.id}>
                        <div className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
                            <div>
                                <p className="font-bold text-lg">{post.players.team1.join(' & ')} vs {post.players.team2.join(' & ')}</p>
                                <p className="text-sm text-gray-500">
                                    Shared by: {post.sharedBy || 'Public'} on {new Date(post.createdAt).toLocaleDateString()}
                                </p>
                                <p className={`text-sm font-semibold text-green-600`}>
                                    Winner: {post.players[post.winner].join(' & ')}
                                </p>
                            </div>
                            <div className="flex space-x-2">
                                <button onClick={() => navigateTo('matchStats', { matchId: post.matchId || post.id, ownerId: post.originalOwnerId || post.ownerId })} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                                    View Stats
                                </button>
                                <button onClick={() => setVisibleProgressMatchId(visibleProgressMatchId === post.id ? null : post.id)} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">
                                    Progress
                                </button>
                            </div>
                        </div>
                        {visibleProgressMatchId === post.id && <MatchProgressView match={post} />}
                    </div>
                ))}
            </div>
        </div>
    );
};

const HowToUse = () => {
    /*
        SEO and Marketing Details for the main HTML file:
        
        <head>
            <title>How to Use Tennis Score Tracker | Track, Analyze, and Share Your Matches</title>
            <meta name="description" content="Learn how to use the Tennis Score Tracker to easily record points, track detailed stats, manage players, and share your match results. Get started in minutes!">
            <meta name="keywords" content="tennis score keeper, tennis tracker app, live tennis scoring, tennis stats, tennis match history, how to use tennis app">
            
            <!-- Open Graph / Facebook -->
            <meta property="og:type" content="website">
            <meta property="og:url" content="YOUR_APP_URL/how-to-use">
            <meta property="og:title" content="How to Use Tennis Score Tracker | Track, Analyze, and Share Your Matches">
            <meta property="og:description" content="A simple guide to mastering the Tennis Score Tracker app. Learn to track points, manage players, and analyze your game.">
            <meta property="og:image" content="YOUR_FEATURE_IMAGE_URL">

            <!-- Twitter -->
            <meta property="twitter:card" content="summary_large_image">
            <meta property="twitter:url" content="YOUR_APP_URL/how-to-use">
            <meta property="twitter:title" content="How to Use Tennis Score Tracker | Track, Analyze, and Share Your Matches">
            <meta property="twitter:description" content="A simple guide to mastering the Tennis Score Tracker app. Learn to track points, manage players, and analyze your game.">
            <meta property="twitter:image" content="YOUR_FEATURE_IMAGE_URL">

            <link rel="canonical" href="YOUR_APP_URL/how-to-use" />
        </head>
    */

    const instructions = [
        {
            icon: "M17 20h5v-2a3 3 0 00-5.356-2.377M12 6a3 3 0 11-6 0 3 3 0 016 0zM12 18H3a2 2 0 01-2-2V9a2 2 0 012-2h9a2 2 0 012 2v7a2 2 0 01-2 2z",
            title: "Manage Player Roster",
            description: "Go to 'Player Roster' to add new players. You can create profiles for yourself, your teammates, and your opponents, including details like skill level and preferred hand."
        },
        {
            icon: "M13 10V3L4 14h7v7l9-11h-7z",
            title: "Start a New Match",
            description: "Navigate to 'New Match' to set up a game. Select players from your roster, choose between singles or doubles, and set the match format, including the number of sets and scoring rules."
        },
        {
            icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4",
            title: "Live Score Tracking",
            description: "During a match, simply tap the 'Point to...' button for the winning player. The app automatically handles game, set, and match scores. You can also track detailed stats like aces and winners."
        },
        {
            icon: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
            title: "View Match History & Stats",
            description: "Go to 'History' to see a list of all your completed and ongoing matches. Click 'View Stats' on any finished match to see a detailed breakdown of performance."
        },
        {
            icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2l-7 7-7-7m14 0v10a1 1 0 01-1 1h-3",
            title: "The Tennis Wall",
            description: "Check out the 'Tennis Wall' to see results from public matches played by the community. You can also view matches that have been shared with you directly."
        },
        {
            icon: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.096 2.572-1.065z",
            title: "Sharing & Settings",
            description: "In 'Settings', you can add email addresses to your share list. Then, from your 'Match History', you can easily share match results with coaches, friends, or family."
        }
    ];

    return (
        <div className="max-w-5xl mx-auto">
            <h2 className="text-3xl font-bold mb-2 text-center">How to Use Tennis Score Tracker</h2>
            <p className="text-center text-gray-600 mb-8">Get the most out of the app with these simple steps.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {instructions.map((item, index) => (
                    <div key={index} className="bg-white p-6 rounded-xl shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 border border-gray-200">
                        <div className="flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-4">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                            </svg>
                        </div>
                        <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                        <p className="text-gray-600">{item.description}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

//----

const Settings = ({ userId }) => {
  //const [emails, setEmails] = useState(["", "", ""]);
  const [emails, setEmails] = useState(["","",""]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchSettings = async () => {
        console.warn("Check for Firestore data");
        //if (!userId?.uid) {
        //setLoading(false);
        //return;
        //}

      try {
        //console.warn("✅ Check for Firestore data");
        const settingsRef = doc(db, `artifacts/${appId}/users/${userId}/settings/main`);
        const snapshot = await getDoc(settingsRef);
        //console.log("✅ Firestore returned:", snapshot.data());
        
        if (snapshot.exists()) {
            const data = snapshot.data();
            //console.log("🔥 Firestore doc found:", data);

            if (data.shareEmails && Array.isArray(data.shareEmails)) {
                //console.log("✅ Using shareEmails array:", data.shareEmails);
                const arr = data.shareEmails;
                setEmails([arr[0] || "", arr[1] || "", arr[2] || ""]);
            } else {
                //console.warn("⚠️ No shareEmails array found. Falling back to blanks.");
                setEmails(["", "", ""]);
            }
        } else {
        //console.warn("⚠️ No settings doc found in Firestore.");
        setEmails(["", "", ""]);
      }
      } catch (err) {
        console.error("Error loading settings:", err);
        setError("Failed to load settings.");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [userId]);

  const handleChange = (index, value) => {
    const updated = [...emails];
    updated[index] = value;
    setEmails(updated);
  };

  const validateEmails = (values) => {
    const emailRegex = /\S+@\S+\.\S+/;

    const trimmed = values.map((v) => (v ? v.trim() : ""));

    // Format check
    for (let i = 0; i < trimmed.length; i++) {
      if (trimmed[i] && !emailRegex.test(trimmed[i])) {
        return `Invalid email at position ${i + 1}`;
      }
    }

    // Duplicate check
    const nonEmpty = trimmed.filter((e) => e !== "").map((e) => e.toLowerCase());
    if (new Set(nonEmpty).size !== nonEmpty.length) {
      return "Duplicate emails are not allowed.";
    }

    return "";
  };

  const handleSave = async () => {
    //if (!user?.uid || !appId) return;

    setError("");
    setMessage("");

    const trimmed = emails.map((e) => (e ? e.trim() : ""));
    const validation = validateEmails(trimmed);

    if (validation) {
      setError(validation);
      return;
    }

    const filtered = trimmed.filter((e) => e !== "");

    try {
      setSaving(true);
      const settingsRef = doc(db, `artifacts/${appId}/users/${userId}/settings/main`);
      await setDoc(
        settingsRef,
        {
          shareEmails: filtered,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setMessage("Emails saved successfully!");
    } catch (err) {
      console.error("Error saving settings:", err);
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6">Loading settings…</div>;
  }

  return (
    <div className="max-w-lg mx-auto p-6 bg-white shadow-md rounded-lg">
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <p className="mb-4 text-gray-600">
        Enter up to 3 email addresses. These will be used when sharing match details.
      </p>

      {error && <div className="mb-3 rounded bg-red-100 p-2 text-red-700">{error}</div>}
      {message && <div className="mb-3 rounded bg-green-100 p-2 text-green-700">{message}</div>}

      {emails.map((email, idx) => (
        <div key={idx} className="mb-3">
          <label className="block text-sm font-medium mb-1">Email {idx + 1}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => handleChange(idx, e.target.value)}
            className="w-full border rounded px-3 py-2"
            placeholder={`Enter email ${idx + 1}`}
          />
        </div>
      ))}

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded disabled:opacity-50"
      >
        {saving ? "Saving…" : "Save"}
      </button>
    </div>
  );
};

//----