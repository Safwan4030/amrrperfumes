import React, { useState, useEffect } from 'react';
import { 
  ShoppingBag, 
  Heart, 
  User, 
  Search
} from 'lucide-react';
import { Currency } from '../utils/helpers';
import { AmrrLogo } from './AmrrLogo';

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  currency?: Currency;
  onCurrencyChange?: (c: Currency) => void;
  currentUser?: { email: string; name: string } | null;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenAccount: () => void;
  onOpenQuiz: () => void;
  onOpenSearch: () => void;
  onOpenAdmin: () => void;
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  wishlistCount,
  currentUser,
  onOpenCart,
  onOpenWishlist,
  onOpenAccount,
  onOpenSearch,
  onNavigate
}) => {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 transition-all duration-300">
      {/* Clean Black & White Navbar */}
      <nav 
        className={`transition-all duration-200 ${
          isScrolled 
            ? 'bg-white/98 backdrop-blur-md py-3 shadow-sm text-black border-b border-gray-200' 
            : 'bg-white text-black py-4 border-b border-gray-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo - AMRR */}
          <div 
            onClick={() => onNavigate('hero')}
            className="cursor-pointer group flex items-center transition-transform hover:opacity-85"
          >
            <AmrrLogo size="md" variant="dark" />
          </div>

          {/* Right Header Icons */}
          <div className="flex items-center space-x-1 sm:space-x-2">

            {/* Search Icon */}
            <button
              onClick={onOpenSearch}
              className="p-2 text-black hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100 cursor-pointer"
              title="Search Fragrances"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Wishlist Icon */}
            <button
              onClick={onOpenWishlist}
              className="p-2 text-black hover:text-gray-600 transition-colors relative rounded-full hover:bg-gray-100 cursor-pointer"
              title="Wishlist"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 bg-black text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Account Icon */}
            <button
              onClick={onOpenAccount}
              className="p-1.5 sm:p-2 text-black hover:text-gray-600 transition-colors rounded-full hover:bg-gray-100 cursor-pointer flex items-center gap-1.5 relative"
              title={currentUser ? `Signed in as ${currentUser.email} (Customer Profile)` : "Customer Profile"}
            >
              <div className="relative">
                <User className="w-5 h-5" />
                {currentUser && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
                )}
              </div>
              {currentUser && (
                <span className="text-[11px] font-bold text-black hidden lg:inline max-w-[85px] truncate">
                  {currentUser.name ? currentUser.name.split(' ')[0] : 'Profile'}
                </span>
              )}
            </button>

            {/* Cart Button */}
            <button
              onClick={onOpenCart}
              className="flex items-center gap-2 bg-black text-white px-3.5 sm:px-4 py-2 rounded-full font-sans font-semibold text-xs tracking-wider hover:bg-gray-800 transition-all shadow-sm cursor-pointer ml-1"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Bag</span>
              <span className="bg-white text-black text-[10px] px-2 py-0.5 rounded-full font-bold">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
};
