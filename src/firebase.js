import React, { useState, useEffect, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, query, onSnapshot, deleteDoc, updateDoc, getDocs } from 'firebase/firestore';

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
  apiKey: "AIzaSyA6u1nP9e7Fi__cxeff7utnjGVH-xJcRmY",
  authDomain: "ttracker-22.firebaseapp.com",
  projectId: "ttracker-22",
  storageBucket: "ttracker-22.firebasestorage.app",
  messagingSenderId: "1056176082006",
  appId: "1:1056176082006:web:f875738464db6c2598bff7",
  measurementId: "G-72D5C9RMR2"
};
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-tennis-app';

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
        }
    };

    const signOutUser = async () => {
        try {
            await signOut(auth);
            setCurrentPage('home'); // Redirect to home on sign out
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    const handleNavigation = (page, data = null) => {
        const protectedRoutes = ['playerRoster', 'addPlayer', 'editPlayer', 'newMatch', 'matchTracker', 'matchHistory', 'matchStats'];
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

    const renderPage = () => {
        switch (currentPage) {
            case 'playerRoster':
                return user ? <PlayerRoster userId={user.uid} navigateTo={handleNavigation} /> : null;
            case 'addPlayer':
                 return user ? <PlayerProfileForm userId={user.uid} navigateTo={handleNavigation} /> : null;
            case 'editPlayer':
                 return user ? <PlayerProfileForm userId={user.uid} navigateTo={handleNavigation} playerId={selectedPlayer} /> : null;
            case 'newMatch':
                return user ? <NewMatchSetup userId={user.uid} navigateTo={handleNavigation} /> : null;
            case 'matchTracker':
                return user ? <MatchTracker userId={user.uid} matchId={selectedMatch} navigateTo={handleNavigation} /> : null;
            case 'matchHistory':
                return user ? <MatchHistory userId={user.uid} navigateTo={handleNavigation} /> : null;
            case 'matchStats':
                return user ? <MatchStats userId={user.uid} matchId={selectedMatch} navigateTo={handleNavigation} /> : null;
            case 'tennisWall':
                return <TennisWall navigateTo={handleNavigation} />;
            case 'tennisInfo':
                return <TennisInfo />;
            default:
                return <HomePage navigateTo={handleNavigation} userId={user?.uid} />;
        }
    };

    if (!isAuthReady) {
        return <div className="flex justify-center items-center h-screen bg-gray-100"><div className="text-xl font-semibold">Loading...</div></div>;
    }

    return (
        <>
            <div className="min-h-screen bg-gray-50 font-sans text-gray-800">
                <Navbar navigateTo={handleNavigation} signOutUser={signOutUser} user={user} />
                <main className="p-4 md:p-8">
                    {renderPage()}
                </main>
                <Footer />
            </div>
            {showLoginPrompt && <LoginPrompt signInWithGoogle={signInWithGoogle} onClose={() => setShowLoginPrompt(false)} />}
        </>
    );
}

const LoginPrompt = ({ signInWithGoogle, onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="p-10 bg-white rounded-lg shadow-xl text-center max-w-sm w-full relative">
            <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
            <div className="w-16 h-16 mx-auto text-green-500"><TennisBallIcon /></div>
            <h1 className="text-2xl font-bold mt-4 mb-2">Sign In Required</h1>
            <p className="text-gray-600 mb-8">Please sign in to access this feature.</p>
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
                            <button onClick={() => navigateTo('matchHistory')} className="nav-link">History</button>
                            <button onClick={() => navigateTo('playerRoster')} className="nav-link">Player Roster</button>
                            <button onClick={() => navigateTo('tennisWall')} className="nav-link">Tennis Wall</button>
                            <button onClick={() => navigateTo('tennisInfo')} className="nav-link">Info</button>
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
                            <option value="matchHistory">History</option>
                            <option value="playerRoster">Roster</option>
                            <option value="tennisWall">Wall</option>
                            <option value="tennisInfo">Info</option>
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

const HomePage = ({ navigateTo, userId }) => (
    <div className="text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-green-700 mb-4">Welcome to the Court!</h1>
        <p className="text-lg text-gray-600 mb-8">Your ultimate companion for tracking tennis matches, stats, and more.</p>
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
);

const HomeCard = ({ title, description, icon, onClick }) => (
    <div onClick={onClick} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow cursor-pointer flex flex-col items-center text-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
        </svg>
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-gray-500">{description}</p>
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
            {players.length === 0 ? (
                <p className="text-center bg-white p-8 rounded-lg shadow">Your roster is empty. Add a player to get started!</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {players.map(player => (
                        <div key={player.id} className="bg-white p-4 rounded-lg shadow-md flex flex-col items-center text-center">
                            <img src={player.photoUrl || 'https://placehold.co/100x100/EBF4FF/7F9CF5?text=Player'} alt={`${player.firstName} ${player.lastName}`} className="w-24 h-24 rounded-full object-cover mb-4 border-4 border-gray-200"/>
                            <h3 className="text-xl font-bold">{player.firstName} {player.lastName}</h3>
                            <p className="text-gray-500">{player.skillLevel}</p>
                            <button onClick={() => navigateTo('editPlayer', player.id)} className="mt-4 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-1 px-3 rounded text-sm">
                                Edit Profile
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

const PlayerProfileForm = ({ userId, navigateTo, playerId }) => {
    const [profile, setProfile] = useState({
        firstName: '', lastName: '', gender: '', age: '', nationality: '',
        photoUrl: '', preferredHand: 'Right', racketType: '', skillLevel: 'Intermediate',
        ustaPoints: '', utr: '', wtn: '', notes: []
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
            alert("First and Last name are required.");
            return;
        }
        try {
            const docRef = isEditing 
                ? doc(db, `artifacts/${appId}/users/${userId}/players/${playerId}`)
                : doc(collection(db, `artifacts/${appId}/users/${userId}/players`));
            
            await setDoc(docRef, profile, { merge: true });
            alert(`Player profile ${isEditing ? 'updated' : 'saved'} successfully!`);
            navigateTo('playerRoster');
        } catch (error) {
            console.error("Error saving profile:", error);
            alert("Failed to save profile.");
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
                        <input name="firstName" value={profile.firstName} onChange={handleChange} placeholder="First Name*" className="form-input" />
                        <input name="lastName" value={profile.lastName} onChange={handleChange} placeholder="Last Name*" className="form-input" />
                        <input name="age" type="number" value={profile.age} onChange={handleChange} placeholder="Age" className="form-input" />
                        <select name="gender" value={profile.gender} onChange={handleChange} className="form-input">
                            <option value="">Select Gender</option>
                            <option>Male</option>
                            <option>Female</option>
                        </select>
                        <div className="relative">
                            <input 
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
                        <input name="photoUrl" value={profile.photoUrl} onChange={handleChange} placeholder="Photo URL" className="form-input" />
                        <select name="preferredHand" value={profile.preferredHand} onChange={handleChange} className="form-input">
                            <option>Right</option>
                            <option>Left</option>
                        </select>
                        <select name="racketType" value={profile.racketType} onChange={handleChange} className="form-input">
                            <option value="">Select Racket</option>
                            {racketBrands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                        </select>
                        <select name="skillLevel" value={profile.skillLevel} onChange={handleChange} className="form-input">
                            <option>Beginner</option>
                            <option>Intermediate</option>
                            <option>Advanced</option>
                            <option>Pro</option>
                        </select>
                        <input name="ustaPoints" value={profile.ustaPoints} onChange={handleChange} placeholder="USTA Points" className="form-input" />
                        <input name="utr" value={profile.utr} onChange={handleChange} placeholder="UTR Rating" className="form-input" />
                        <input name="wtn" value={profile.wtn} onChange={handleChange} placeholder="ITF World Tennis Number" className="form-input" />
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


const NewMatchSetup = ({ userId, navigateTo }) => {
    const [matchType, setMatchType] = useState('singles');
    const [players, setPlayers] = useState({ team1: [null], team2: [null] });
    const [roster, setRoster] = useState([]);
    const [setFormat, setSetFormat] = useState('regular'); 
    const [adScoring, setAdScoring] = useState(true);
    const [superTiebreak, setSuperTiebreak] = useState('none');
    const [isPrivate, setIsPrivate] = useState(false);
    const [tossWinner, setTossWinner] = useState('team1');
    const [notes, setNotes] = useState('');
    const [details, setDetails] = useState({
        tournament: '', facility: '', city: '', state: '', 
        surface: 'Hard', division: 'G10'
    });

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
    };

    const startMatch = async () => {
        const team1Players = players.team1.filter(p => p);
        const team2Players = players.team2.filter(p => p);

        if (team1Players.length === 0 || team2Players.length === 0) {
            alert("Please select at least one player for each team.");
            return;
        }

        const getPlayerNames = (team) => team.map(p => `${p.firstName} ${p.lastName}`);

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
            server: { team: tossWinner === 'team1' ? 1 : 2, playerIndex: 0 },
            status: 'ongoing',
            createdAt: new Date().toISOString(),
            isPrivate: isPrivate,
            stats: {
                team1: { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, forcedErrors: 0 },
                team2: { aces: 0, doubleFaults: 0, winners: 0, unforcedErrors: 0, forcedErrors: 0 },
            }
        };

        try {
            const docRef = await addDoc(collection(db, `artifacts/${appId}/users/${userId}/matches`), matchData);
            navigateTo('matchTracker', docRef.id);
        } catch (error) {
            console.error("Error starting match:", error);
            alert("Could not start the match. Please try again.");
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
                    <button onClick={() => handleMatchTypeChange('doubles')} className={`flex-1 py-2 px-4 rounded-lg transition ${matchType === 'doubles' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-200'}`}>Doubles</button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
                <div>
                    <h3 className="text-xl font-semibold mb-3">Team 1</h3>
                    <PlayerSelect value={players.team1[0]} onChange={handlePlayerChange} team="team1" index={0} availablePlayers={availableForTeam1} />
                    {matchType === 'doubles' && <PlayerSelect value={players.team1[1]} onChange={handlePlayerChange} team="team1" index={1} availablePlayers={availableForTeam1} />}
                </div>
                <div>
                    <h3 className="text-xl font-semibold mb-3">Team 2</h3>
                    <PlayerSelect value={players.team2[0]} onChange={handlePlayerChange} team="team2" index={0} availablePlayers={availableForTeam2} />
                    {matchType === 'doubles' && <PlayerSelect value={players.team2[1]} onChange={handlePlayerChange} team="team2" index={1} availablePlayers={availableForTeam2} />}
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
                        <select value={superTiebreak} onChange={(e) => setSuperTiebreak(e.target.value)} className="form-input w-full" disabled={setFormat === 'pro'}>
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
                    <input name="city" value={details.city} onChange={handleDetailsChange} placeholder="City" className="form-input" />
                    <input name="state" value={details.state} onChange={handleDetailsChange} placeholder="State" className="form-input" />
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

    const _calculateScoreUpdate = (matchState, scoringTeamKey) => {
        const opponentTeamKey = scoringTeamKey === 'team1' ? 'team2' : 'team1';
        const { score, format } = matchState;

        if (score.mode === 'tiebreak' || score.mode === 'superTiebreak') {
            score[scoringTeamKey].tiebreak += 1;
            const tiebreakPointsToWin = score.mode === 'superTiebreak' ? parseInt(format.superTiebreak) : 7;
            if (score[scoringTeamKey].tiebreak >= tiebreakPointsToWin && score[scoringTeamKey].tiebreak - score[opponentTeamKey].tiebreak >= 2) {
                score[scoringTeamKey].games += 1;
                handleSetWin(matchState, scoringTeamKey);
            }
        } else {
            const pointSequence = ['0', '15', '30', '40'];
            const currentPoints = score[scoringTeamKey].points;
            const opponentPoints = score[opponentTeamKey].points;

            if ((format.adScoring && currentPoints === 'AD') || (currentPoints === '40' && pointSequence.indexOf(opponentPoints) < 3) || (!format.adScoring && currentPoints === '40')) {
                handleGameWin(matchState, scoringTeamKey);
            } else if (format.adScoring && currentPoints === '40' && opponentPoints === '40') {
                score[scoringTeamKey].points = 'AD';
            } else if (format.adScoring && currentPoints === '40' && opponentPoints === 'AD') {
                score[opponentTeamKey].points = '40';
            } else {
                const currentIndex = pointSequence.indexOf(currentPoints);
                score[scoringTeamKey].points = pointSequence[currentIndex + 1];
            }
        }
        return matchState;
    };

    const handleGameWin = (matchState, winningTeamKey) => {
        matchState.score[winningTeamKey].games += 1;
        matchState.score.team1.points = '0';
        matchState.score.team2.points = '0';
        matchState.server.team = matchState.server.team === 1 ? 2 : 1;
        const { score, format } = matchState;
        const opponentTeamKey = winningTeamKey === 'team1' ? 'team2' : 'team1';
        const gamesToWinSet = format.setFormat === 'short' ? 4 : (format.setFormat === 'pro' ? 8 : 6);
        const tiebreakAt = gamesToWinSet -1;

        if (score.team1.games === tiebreakAt && score.team2.games === tiebreakAt) {
            matchState.score.mode = 'tiebreak';
            return;
        }
        if (score[winningTeamKey].games >= gamesToWinSet && score[winningTeamKey].games - score[opponentTeamKey].games >= 2) {
            handleSetWin(matchState, winningTeamKey);
        }
    };

    const handleSetWin = (matchState, winningTeamKey) => {
        matchState.score[winningTeamKey].sets += 1;
        matchState.sets.push({ team1: matchState.score.team1.games, team2: matchState.score.team2.games });
        matchState.score.team1.games = 0;
        matchState.score.team2.games = 0;
        matchState.score.team1.tiebreak = 0;
        matchState.score.team2.tiebreak = 0;
        matchState.score.mode = 'regular';
        const { score, format } = matchState;

        if (score[winningTeamKey].sets >= format.setsToWin) {
            matchState.status = 'completed';
            matchState.winner = winningTeamKey;
            return;
        }
        if (format.superTiebreak !== 'none' && score.team1.sets === 1 && score.team2.sets === 1) {
            matchState.score.mode = 'superTiebreak';
        }
    };

    const updateScore = (scoringTeamKey) => {
        if (match.status === 'completed') return;
        let newMatch = JSON.parse(JSON.stringify(match));
        newMatch = _calculateScoreUpdate(newMatch, scoringTeamKey);
        updateMatchInDb(newMatch);
    };

    const updateStat = (teamKey, statKey) => {
        if (match.status === 'completed') return;
        let newMatch = JSON.parse(JSON.stringify(match));
        newMatch.stats[teamKey][statKey] += 1;

        const opponentTeamKey = teamKey === 'team1' ? 'team2' : 'team1';

        if (statKey === 'aces' || statKey === 'winners' || statKey === 'forcedErrors') {
            newMatch = _calculateScoreUpdate(newMatch, teamKey);
        } else if (statKey === 'doubleFaults' || statKey === 'unforcedErrors') {
            newMatch = _calculateScoreUpdate(newMatch, opponentTeamKey);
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
            matchId: completedMatch.id,
            ownerId: completedMatch.ownerId,
            players: completedMatch.players,
            score: completedMatch.score,
            winner: completedMatch.winner,
            type: completedMatch.type,
            createdAt: new Date().toISOString()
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
                <div className="grid grid-cols-4 items-center text-center">
                    <div className="font-bold text-lg col-span-2">Players</div>
                    <div className="font-bold text-lg">Sets</div>
                    <div className="font-bold text-lg">Games</div>
                </div>
                <div className="grid grid-cols-4 items-center text-center mt-3 text-xl">
                    <div className="text-left text-green-400 flex items-center col-span-2">
                        {match.server.team === 1 && !isTiebreak && <TennisBallIcon />}
                        <span className="ml-2">{match.players.team1.join(' & ')}</span>
                    </div>
                    <div>{score.team1.sets}</div>
                    <div>{score.team1.games}</div>
                </div>
                <div className="grid grid-cols-4 items-center text-center mt-2 text-xl">
                    <div className="text-left text-green-400 flex items-center col-span-2">
                       {match.server.team === 2 && !isTiebreak && <TennisBallIcon />}
                       <span className="ml-2">{match.players.team2.join(' & ')}</span>
                    </div>
                    <div>{score.team2.sets}</div>
                    <div>{score.team2.games}</div>
                </div>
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
                        <button onClick={() => updateStat('team1', 'aces')} className="stat-btn bg-green-200">Ace ({match.stats.team1.aces})</button>
                        <button onClick={() => updateStat('team1', 'doubleFaults')} className="stat-btn bg-yellow-200">Double Fault ({match.stats.team1.doubleFaults})</button>
                        <button onClick={() => updateStat('team1', 'winners')} className="stat-btn bg-blue-200">Winner ({match.stats.team1.winners})</button>
                        <button onClick={() => updateStat('team1', 'forcedErrors')} className="stat-btn bg-indigo-200">Forced Error ({match.stats.team1.forcedErrors})</button>
                        <button onClick={() => updateStat('team1', 'unforcedErrors')} className="stat-btn bg-red-200">Unforced Error ({match.stats.team1.unforcedErrors})</button>
                    </div>
                    <div>
                        <h4 className="font-bold mb-2">{match.players.team2.join(' & ')}</h4>
                        <button onClick={() => updateStat('team2', 'aces')} className="stat-btn bg-green-200">Ace ({match.stats.team2.aces})</button>
                        <button onClick={() => updateStat('team2', 'doubleFaults')} className="stat-btn bg-yellow-200">Double Fault ({match.stats.team2.doubleFaults})</button>
                        <button onClick={() => updateStat('team2', 'winners')} className="stat-btn bg-blue-200">Winner ({match.stats.team2.winners})</button>
                        <button onClick={() => updateStat('team2', 'forcedErrors')} className="stat-btn bg-indigo-200">Forced Error ({match.stats.team2.forcedErrors})</button>
                        <button onClick={() => updateStat('team2', 'unforcedErrors')} className="stat-btn bg-red-200">Unforced Error ({match.stats.team2.unforcedErrors})</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const MatchHistory = ({ userId, navigateTo }) => {
    const [matches, setMatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!userId) {
            setIsLoading(false);
            return;
        }
        const q = query(collection(db, `artifacts/${appId}/users/${userId}/matches`));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const matchesData = [];
            querySnapshot.forEach((doc) => {
                matchesData.push({ id: doc.id, ...doc.data() });
            });
            matchesData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setMatches(matchesData);
            setIsLoading(false);
        }, (error) => {
            console.error("Error fetching match history:", error);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, [userId]);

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

    if (matches.length === 0) return <div className="text-center p-8">No matches played yet. Go start one!</div>;

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center">Match History</h2>
            <div className="space-y-4">
                {matches.map(match => (
                    <div key={match.id} className="bg-white p-4 rounded-lg shadow-md flex justify-between items-center">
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
                        </div>
                        <div>
                            {match.status === 'completed' ? (
                                <button onClick={() => navigateTo('matchStats', match.id)} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                                    View Stats
                                </button>
                            ) : (
                                <button onClick={() => navigateTo('matchTracker', match.id)} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-4 rounded">
                                    Resume Match
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const MatchStats = ({ userId, matchId, navigateTo, preloadedMatch }) => {
    const [match, setMatch] = useState(preloadedMatch || null);
    const [isLoading, setIsLoading] = useState(!preloadedMatch);
    const [editableNotes, setEditableNotes] = useState('');
    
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
                const matchRef = doc(db, `artifacts/${appId}/users/${userId}/matches/${matchId}`);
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
        const matchRef = doc(db, `artifacts/${appId}/users/${userId}/matches/${matchId}`);
        try {
            await updateDoc(matchRef, { notes: editableNotes });
            alert("Notes updated successfully!");
        } catch (error) {
            console.error("Error updating notes:", error);
            alert("Failed to update notes.");
        }
    };

    if (isLoading) return <div>Loading stats...</div>;
    if (!match) return <div>Match not found.</div>;

    const { players, score, winner, stats, sets, details } = match;
    const winningTeam = players[winner];
    const losingTeamKey = winner === 'team1' ? 'team2' : 'team1';
    const losingTeam = players[losingTeamKey];

    return (
        <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-xl">
            <h2 className="text-3xl font-bold mb-2 text-center">Match Result</h2>
            <p className="text-center text-gray-500 mb-6">{new Date(match.createdAt).toLocaleString()}</p>
            <div className="text-center mb-8">
                <p className="text-lg">Winner</p>
                <p className="text-4xl font-bold text-green-600">{winningTeam.join(' & ')}</p>
                <p className="text-xl mt-2">defeated</p>
                <p className="text-2xl font-semibold text-gray-700">{losingTeam.join(' & ')}</p>
            </div>
            <div className="bg-gray-800 text-white rounded-lg p-4 mb-8 text-center">
                <h3 className="text-xl font-bold mb-2">Final Score</h3>
                <div className="flex justify-center items-center space-x-4 text-2xl">
                    <span>{score.team1.sets}</span><span>-</span><span>{score.team2.sets}</span>
                </div>
                 <div className="text-sm text-gray-400 mt-2">
                    Set Scores: {sets.map(s => `${s.team1}-${s.team2}`).join(', ')}
                </div>
            </div>
            <h3 className="text-2xl font-bold mb-4 text-center">Match Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <StatCard teamName={players.team1.join(' & ')} teamStats={stats.team1} />
                <StatCard teamName={players.team2.join(' & ')} teamStats={stats.team2} />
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
                <button onClick={() => navigateTo('home')} className="bg-green-500 hover:bg-green-700 text-white font-bold py-2 px-6 rounded">
                    Back to Home
                </button>
            </div>
        </div>
    );
};

const StatCard = ({ teamName, teamStats }) => (
    <div className="bg-gray-50 p-6 rounded-lg border">
        <h4 className="text-xl font-bold mb-4 text-center">{teamName}</h4>
        <div className="space-y-3">
            <div className="flex justify-between"><span>Aces:</span> <span className="font-semibold">{teamStats.aces}</span></div>
            <div className="flex justify-between"><span>Double Faults:</span> <span className="font-semibold">{teamStats.doubleFaults}</span></div>
            <div className="flex justify-between"><span>Winners:</span> <span className="font-semibold">{teamStats.winners}</span></div>
            <div className="flex justify-between"><span>Forced Errors:</span> <span className="font-semibold">{teamStats.forcedErrors}</span></div>
            <div className="flex justify-between"><span>Unforced Errors:</span> <span className="font-semibold">{teamStats.unforcedErrors}</span></div>
        </div>
    </div>
);

const TennisWall = ({ navigateTo }) => {
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const q = query(collection(db, `artifacts/${appId}/public/data/wall`));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const wallPosts = [];
            querySnapshot.forEach((doc) => {
                wallPosts.push({ id: doc.id, ...doc.data() });
            });
            wallPosts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setPosts(wallPosts);
            setIsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (isLoading) return <div>Loading Tennis Wall...</div>;
    if (posts.length === 0) return <div className="text-center p-8">The Tennis Wall is empty. Complete a public match to be the first!</div>;

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-bold mb-6 text-center">Tennis Wall</h2>
            <p className="text-center text-gray-600 mb-8">Public results from the community.</p>
            <div className="space-y-4">
                {posts.map(post => (
                    <div key={post.id} className="bg-white p-5 rounded-lg shadow-md">
                        <p className="text-sm text-gray-500 mb-2">{new Date(post.createdAt).toLocaleString()}</p>
                        <p className="text-lg">
                            <span className="font-bold text-green-600">{post.players[post.winner].join(' & ')}</span>
                            <span> defeated </span>
                            <span className="font-semibold">{post.players[post.winner === 'team1' ? 'team2' : 'team1'].join(' & ')}</span>
                        </p>
                        <p className="text-xl font-mono mt-1">Score: {post.score.team1.sets} - {post.score.team2.sets}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

const TennisInfo = () => {
    const facts = [
        "The fastest tennis serve was 263.4 km/h (163.7 mph) by Sam Groth.",
        "A standard tennis ball has a diameter between 2.575 and 2.700 inches.",
        "The term 'love' for zero points is believed to come from the French word 'l'oeuf', meaning egg, which resembles a zero.",
        "Wimbledon is the oldest tennis tournament in the world, founded in 1877.",
        "The longest tennis match lasted 11 hours and 5 minutes between John Isner and Nicolas Mahut at Wimbledon 2010."
    ];
    const quotes = [
        { text: "The mark of a great champion is the ability to win when you are not playing your best.", author: "Pete Sampras" },
        { text: "Losing is not my enemy, fear of losing is my enemy.", author: "Rafael Nadal" },
        { text: "I fear no one, but I respect everyone.", author: "Roger Federer" },
        { text: "Pressure is a privilege - it only comes to those who earn it.", author: "Billie Jean King" }
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <h2 className="text-3xl font-bold mb-4 text-center">Tennis Facts</h2>
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <ul className="list-disc list-inside space-y-2">
                        {facts.map((fact, index) => <li key={index}>{fact}</li>)}
                    </ul>
                </div>
            </div>
            <div>
                <h2 className="text-3xl font-bold mb-4 text-center">Famous Quotes</h2>
                <div className="space-y-4">
                    {quotes.map((quote, index) => (
                        <blockquote key={index} className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
                            <p className="text-lg italic">"{quote.text}"</p>
                            <footer className="text-right mt-2 font-semibold">- {quote.author}</footer>
                        </blockquote>
                    ))}
                </div>
            </div>
        </div>
    );
};
