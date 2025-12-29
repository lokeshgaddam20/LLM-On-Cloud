import { useState, useEffect } from 'react';
import Head from 'next/head';
import Dashboard from '../components/Dashboard';

export default function Home() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

  useEffect(() => {
    // Set initial time on client
    setCurrentTime(new Date().toLocaleTimeString());
    
    // Update time every second
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);

    fetchStats();
    // Refresh stats every 30 seconds
    const statsInterval = setInterval(fetchStats, 30000);
    
    return () => {
      clearInterval(timeInterval);
      clearInterval(statsInterval);
    };
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/stats`);
      if (!response.ok) {
        throw new Error('Failed to fetch stats');
      }
      const data = await response.json();
      setStats(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching stats:', err);
      setError(err.message);
      // Use mock data on error for demo purposes
      setStats({
        total_cost: 47.82,
        usage_by_team: [
          { team: 'Marketing', tokens: 15420 },
          { team: 'Engineering', tokens: 28750 },
          { team: 'Sales', tokens: 9830 },
          { team: 'Support', tokens: 12450 },
        ],
        security_events: [
          { type: 'Credit Card', count: 12 },
          { type: 'Email Address', count: 8 },
          { type: 'Phone Number', count: 5 },
          { type: 'SSN', count: 3 },
        ],
        total_requests: 1847,
        blocked_requests: 28,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Gatekeeper - GenAI Security Portal</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="min-h-screen p-4 md:p-8">
        {/* Header */}
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl animated-gradient flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold gradient-text">
                Gatekeeper
              </h1>
              <p className="text-sm text-gray-400">GenAI Security Portal</p>
            </div>
          </div>
        </header>

        {/* Status indicator */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm">
            ⚠️ Using demo data - Backend connection failed: {error}
          </div>
        )}

        {/* Dashboard */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-12 h-12 border-4 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
          </div>
        ) : (
          <Dashboard stats={stats} />
        )}

        {/* Footer */}
        <footer className="mt-12 text-center text-gray-500 text-sm">
          <p>Gatekeeper v1.0 • Secure GenAI Gateway</p>
          {currentTime && (
            <p className="mt-1">
              Last updated: {currentTime}
            </p>
          )}
        </footer>
      </main>
    </>
  );
}
