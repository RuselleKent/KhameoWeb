// FRONTEND ONLY: layout shell for the signed-in app. No backend calls.

import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

/**
 * Sidebar on the left, the current page on the right (web only), with your profile and notifications
 * floating at the top right. The sidebar is fixed at full height so it never gets cut off when the page scrolls.
 */
export default function AppLayout() {
    return (
        <div className="min-h-dvh min-w-[1024px] bg-canvas">
            <Sidebar />

            <main className="ml-[240px] px-14 pb-8">
                <TopBar />
                <Outlet />
            </main>
        </div>
    );
}