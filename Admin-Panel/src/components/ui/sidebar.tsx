import React, { createContext, useContext, useState, useEffect } from "react"
import { LucideIcon } from "lucide-react"

type SidebarContextType = {
    state: "expanded" | "collapsed"
    open: boolean
    setOpen: (open: boolean) => void
    isMobile: boolean
    toggleSidebar: () => void
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined)

export function useSidebar() {
    const context = useContext(SidebarContext)
    if (!context) {
        throw new Error("useSidebar must be used within a SidebarProvider")
    }
    return context
}

export function SidebarProvider({
    children,
    defaultOpen = true,
}: {
    children: React.ReactNode
    defaultOpen?: boolean
}) {
    const [open, setOpen] = useState(() => {
        const saved = localStorage.getItem("sidebar_state")
        return saved ? JSON.parse(saved) : defaultOpen
    })
    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        localStorage.setItem("sidebar_state", JSON.stringify(open))

        const checkMobile = () => setIsMobile(window.innerWidth <= 768)
        checkMobile()
        window.addEventListener("resize", checkMobile)
        return () => window.removeEventListener("resize", checkMobile)
    }, [open])

    const toggleSidebar = () => setOpen(!open)

    return (
        <SidebarContext.Provider
            value={{
                state: open ? "expanded" : "collapsed",
                open,
                setOpen,
                isMobile,
                toggleSidebar,
            }}
        >
            <div className={`sidebar-provider ${open ? "sidebar-open" : "sidebar-closed"}`}>
                {children}
            </div>
        </SidebarContext.Provider>
    )
}

export function Sidebar({ children }: { children: React.ReactNode }) {
    const { open, isMobile } = useSidebar()

    return (
        <aside className={`sidebar-container ${open ? "expanded" : "collapsed"} ${isMobile ? "mobile" : ""}`}>
            {children}
        </aside>
    )
}

export function SidebarHeader({ children }: { children: React.ReactNode }) {
    return <div className="sidebar-header-ui">{children}</div>
}

export function SidebarContent({ children }: { children: React.ReactNode }) {
    return <div className="sidebar-content-ui">{children}</div>
}

export function SidebarFooter({ children }: { children: React.ReactNode }) {
    return <div className="sidebar-footer-ui">{children}</div>
}

export function SidebarGroup({ children, label }: { children: React.ReactNode; label?: string }) {
    return (
        <div className="sidebar-group-ui">
            {label && <div className="sidebar-group-label">{label}</div>}
            <div className="sidebar-group-content">{children}</div>
        </div>
    )
}

export function SidebarMenu({ children }: { children: React.ReactNode }) {
    return <nav className="sidebar-menu-ui">{children}</nav>
}

export function SidebarMenuItem({ children }: { children: React.ReactNode }) {
    return <div className="sidebar-menu-item">{children}</div>
}

type SidebarMenuButtonProps = {
    children: React.ReactNode
    isActive?: boolean
    onClick?: () => void
    icon?: LucideIcon
    tooltip?: string
}

export function SidebarMenuButton({ children, isActive, onClick, icon: Icon, tooltip }: SidebarMenuButtonProps) {
    const { open } = useSidebar()

    return (
        <button
            className={`sidebar-menu-btn ${isActive ? "active" : ""}`}
            onClick={onClick}
            title={!open ? tooltip : ""}
        >
            {Icon && <Icon size={20} className="menu-icon" />}
            {open && <span className="menu-label">{children}</span>}
            {isActive && open && <div className="active-indicator" />}
        </button>
    )
}
