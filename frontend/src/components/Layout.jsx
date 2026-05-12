import { useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNavBar from './TopNavBar';

export default function Layout({ children }) {
  const [aiPanelOpen, setAiPanelOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-on-background">
      <Sidebar />
      <main className="flex-1 ml-64 overflow-y-auto min-h-screen flex flex-col">
        <TopNavBar />
        <div className="p-margin-desktop space-y-lg max-w-container-max mx-auto w-full flex-1">
          {children}
        </div>
      </main>

      {/* FAB — Quick AI Action */}
      <div className="fixed bottom-8 right-8 z-50 flex flex-col items-end gap-3">
        {aiPanelOpen && (
          <div className="bg-surface rounded-2xl shadow-2xl border border-outline-variant/20 p-4 w-56 space-y-2 animate-fade-in">
            <p className="font-label-md text-label-md text-on-surface-variant text-xs uppercase tracking-wider mb-3">Quick Actions</p>
            <Link to="/insights"
              onClick={() => setAiPanelOpen(false)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined text-primary text-[20px]">auto_awesome</span>
              <span className="font-body-sm text-body-sm text-on-surface">AI Insights</span>
            </Link>
            <Link to="/alerts"
              onClick={() => setAiPanelOpen(false)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined text-primary text-[20px]">notifications</span>
              <span className="font-body-sm text-body-sm text-on-surface">Manage Alerts</span>
            </Link>
            <Link to="/saved"
              onClick={() => setAiPanelOpen(false)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined text-primary text-[20px]">bookmark</span>
              <span className="font-body-sm text-body-sm text-on-surface">Saved Articles</span>
            </Link>
            <Link to="/news"
              onClick={() => setAiPanelOpen(false)}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container-low transition-colors">
              <span className="material-symbols-outlined text-primary text-[20px]">newspaper</span>
              <span className="font-body-sm text-body-sm text-on-surface">News Feed</span>
            </Link>
          </div>
        )}
        <button
          onClick={() => setAiPanelOpen(prev => !prev)}
          className="w-14 h-14 bg-primary text-on-primary rounded-full shadow-2xl shadow-primary/30 flex items-center justify-center hover:scale-110 transition-transform active:scale-95"
          title="Quick Actions"
        >
          <span
            className="material-symbols-outlined text-[28px] transition-transform duration-300"
            style={{
              fontVariationSettings: "'FILL' 1",
              transform: aiPanelOpen ? 'rotate(45deg)' : 'rotate(0deg)',
            }}
          >
            {aiPanelOpen ? 'close' : 'auto_awesome'}
          </span>
        </button>
      </div>
    </div>
  );
}
