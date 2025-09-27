const UpdateScoreModal1 = ({ match, onUpdate, onCancel }) => {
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

//------


const UpdateScoreModal2 = ({ match, onUpdate, onCancel }) => {
    const [team1Sets, setTeam1Sets] = React.useState(0);
    const [team2Sets, setTeam2Sets] = React.useState(0);
    const [team1Games, setTeam1Games] = React.useState(0);
    const [team2Games, setTeam2Games] = React.useState(0);
    const [team1Points, setTeam1Points] = React.useState("0");
    const [team2Points, setTeam2Points] = React.useState("0");
    const [team1Tiebreak, setTeam1Tiebreak] = React.useState(0);
    const [team2Tiebreak, setTeam2Tiebreak] = React.useState(0);
    const [setScores, setSetScores] = React.useState([
        { team1Games: 0, team2Games: 0 },
        { team1Games: 0, team2Games: 0 },
        { team1Games: 0, team2Games: 0 }
    ]);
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

                // Load current score
                setTeam1Sets(data.score.team1.sets || 0);
                setTeam2Sets(data.score.team2.sets || 0);
                setTeam1Games(data.score.team1.games || 0);
                setTeam2Games(data.score.team2.games || 0);
                setTeam1Points(data.score.team1.points || "0");
                setTeam2Points(data.score.team2.points || "0");
                setTeam1Tiebreak(data.score.team1.tiebreak || 0);
                setTeam2Tiebreak(data.score.team2.tiebreak || 0);

                // Load set-by-set scores
                if (Array.isArray(data.sets)) {
                    const updatedSetScores = data.sets.map(set => ({
                        team1Games: set.team1Games || 0,
                        team2Games: set.team2Games || 0
                    }));
                    while (updatedSetScores.length < 3) {
                        updatedSetScores.push({ team1Games: 0, team2Games: 0 });
                    }
                    setSetScores(updatedSetScores);
                }
            }

            setLoading(false);
        };

        loadMatchData();
    }, [match]);

    const handleSetScoreChange = (setIndex, team, value) => {
        const newScores = [...setScores];
        if (team === "team1") {
            newScores[setIndex].team1Games = parseInt(value) || 0;
        } else {
            newScores[setIndex].team2Games = parseInt(value) || 0;
        }
        setSetScores(newScores);
    };

    const validateScore = () => {
        const validPoints = ["0", "15", "30", "40", "Ad"];

        if (
            team1Sets < 0 || team2Sets < 0 ||
            team1Games < 0 || team2Games < 0 ||
            team1Tiebreak < 0 || team2Tiebreak < 0
        ) {
            return "Scores cannot be negative.";
        }

        if (team1Games > 7 || team2Games > 7) {
            return "Games cannot be greater than 7 in a set.";
        }

        if (!validPoints.includes(team1Points) || !validPoints.includes(team2Points)) {
            return "Points must be 0, 15, 30, 40, or Ad.";
        }

        if ((team1Games === 6 && team2Games === 6) &&
            (team1Tiebreak === 0 && team2Tiebreak === 0)) {
            return "Tiebreak score required when games are 6–6.";
        }

        for (let i = 0; i < setScores.length; i++) {
            const s = setScores[i];
            if (s.team1Games < 0 || s.team2Games < 0) {
                return `Set ${i + 1} scores cannot be negative.`;
            }
            if (s.team1Games > 7 || s.team2Games > 7) {
                return `Set ${i + 1} games cannot be greater than 7.`;
            }
            if (s.team1Games === 7 && s.team2Games === 7) {
                return `Set ${i + 1} cannot be 7–7.`;
            }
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
            format: match.format,
            details: match.details,
            notes: match.notes,
            sets: setScores.map(s => ({
                team1Games: s.team1Games,
                team2Games: s.team2Games
            })),
            games: match.games,
            pointHistory: match.pointHistory,
            startTime: match.startTime,
            endTime: match.endTime,
            currentPointStartTime: match.currentPointStartTime,
            currentGameStartTime: match.currentGameStartTime,
            currentSetStartTime: match.currentSetStartTime,
            server: match.server,
            status: match.status,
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
            <form onSubmit={handleSubmit} className="p-8 bg-white rounded-lg shadow-xl text-center max-w-md w-full">
                <h2 className="text-2xl font-bold mb-4">Update Match Score</h2>
                <p className="mb-4 text-gray-600 font-semibold">
                    {match.players.team1.join(" & ")} vs {match.players.team2.join(" & ")}
                </p>

                {error && <div className="bg-red-100 text-red-700 p-2 mb-4 rounded">{error}</div>}

                {/* Current live score */}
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

                {/* Per set scores */}
                <h3 className="text-lg font-bold mb-2">Set-by-Set Games</h3>
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div></div>
                    <div className="font-bold text-green-600">Team 1</div>
                    <div className="font-bold text-blue-600">Team 2</div>

                    {setScores.map((set, idx) => (
                        <React.Fragment key={idx}>
                            <label className="font-semibold">Set {idx + 1}</label>
                            <input type="number" value={set.team1Games} onChange={(e) => handleSetScoreChange(idx, "team1", e.target.value)} className="form-input" />
                            <input type="number" value={set.team2Games} onChange={(e) => handleSetScoreChange(idx, "team2", e.target.value)} className="form-input" />
                        </React.Fragment>
                    ))}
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



