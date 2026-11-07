import Sidebar from './Sidebar.jsx'
import Header from './Header.jsx'
import './AppLayout.css'

export default function AppLayout({ children }) {
  return <div className="hosp-ui app-layout"><Sidebar /><div className="app-workspace"><Header /><main>{children}</main></div></div>
}



