"use client"

import type { CSSProperties, ReactNode } from "react"
import { Toaster } from "sonner"
import { AuthProvider } from "@/context/AuthContext"
import { CartProvider } from "@/context/CartContext"
import { StoreSettingsProvider } from "@/context/StoreSettingsContext"
import { ThemeProvider } from "@/context/ThemeContext"
import { UIProvider } from "@/context/UIContext"
import { WishlistProvider } from "@/context/WishlistContext"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <UIProvider>
        <AuthProvider>
          <StoreSettingsProvider>
            <WishlistProvider>
              <CartProvider>
                {children}
                <Toaster
                  theme="light"
                  position="bottom-right"
                  expand={false}
                  closeButton
                  visibleToasts={6}
                  gap={10}
                  offset={24}
                  duration={4500}
                  className="nd-toaster"
                  style={
                    {
                      zIndex: 4000,
                      "--normal-bg": "#ffffff",
                      "--normal-text": "#2e2210",
                      "--normal-border": "rgba(184, 134, 11, 0.32)",
                      "--success-bg": "#ffffff",
                      "--success-text": "#2e2210",
                      "--success-border": "rgba(184, 134, 11, 0.32)",
                      "--error-bg": "#fff7f4",
                      "--error-text": "#7a2e1f",
                      "--error-border": "rgba(180, 70, 40, 0.32)",
                    } as CSSProperties
                  }
                  toastOptions={{
                    closeButton: true,
                    classNames: {
                      toast: "nd-toast",
                      title: "nd-toast-title",
                      description: "nd-toast-description",
                      closeButton: "nd-toast-close",
                    },
                  }}
                />
              </CartProvider>
            </WishlistProvider>
          </StoreSettingsProvider>
        </AuthProvider>
      </UIProvider>
    </ThemeProvider>
  )
}
