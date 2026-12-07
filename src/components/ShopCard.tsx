import React from 'react';
import { Shop } from '../types';
import { useApp } from '../context/AppContext';
import { formatDistance } from '../utils/distance';
import { Star, MapPin, Clock, MessageCircle, ChevronRight, CheckCircle2 } from 'lucide-react';

interface ShopCardProps {
  shop: Shop;
}

export const ShopCard: React.FC<ShopCardProps> = ({ shop }) => {
  const { setSelectedShop } = useApp();

  return (
    <div
      onClick={() => setSelectedShop(shop)}
      className="bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-md transition-all active:scale-[0.99] cursor-pointer flex flex-col"
    >
      {/* Top Banner & Badges */}
      <div className="relative h-36 w-full bg-slate-200 overflow-hidden">
        <img
          src={shop.bannerImage}
          alt={shop.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>

        {/* Distance Badge */}
        <div className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur-md text-white text-[11px] font-bold px-2 py-0.5 rounded-lg flex items-center gap-1">
          <MapPin className="w-3 h-3 text-emerald-400" />
          <span>{shop.distanceKm !== undefined ? formatDistance(shop.distanceKm) : 'Nearby'}</span>
        </div>

        {/* Category Badge */}
        <div className="absolute top-2.5 right-2.5 bg-emerald-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
          {shop.category}
        </div>

        {/* Bottom Banner Content */}
        <div className="absolute bottom-2.5 left-3 right-3 text-white">
          <div className="flex items-center gap-1.5">
            <h3 className="font-bold text-base text-white drop-shadow leading-snug line-clamp-1">{shop.name}</h3>
            {shop.isVerified && (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 fill-emerald-400/20" />
            )}
          </div>
          <p className="text-xs text-slate-200 line-clamp-1 opacity-90">{shop.address}</p>
        </div>
      </div>

      {/* Body Info */}
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        {/* Rating and Delivery time */}
        <div className="flex items-center justify-between text-xs mb-2">
          <div className="flex items-center gap-1.5">
            <span className="bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 text-[11px]">
              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
              {shop.rating}
            </span>
            <span className="text-slate-500 text-[11px]">({shop.reviewCount}+ ratings)</span>
          </div>

          <div className="flex items-center gap-1 text-slate-600 text-[11px] font-medium">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>~{shop.minDeliveryTimeMins} mins delivery</span>
          </div>
        </div>

        {/* Specialities tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {shop.specialities.slice(0, 3).map((tag, idx) => (
            <span
              key={idx}
              className="bg-slate-100 text-slate-700 text-[10px] font-medium px-2 py-0.5 rounded-md"
            >
              {tag}
            </span>
          ))}
          {shop.specialities.length > 3 && (
            <span className="text-[10px] text-slate-500 font-medium self-center">
              +{shop.specialities.length - 3} more
            </span>
          )}
        </div>

        {/* Action Button: Connect on WhatsApp */}
        <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedShop(shop);
            }}
            className="flex-1 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 active:scale-[0.98] text-white py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition"
          >
            <MessageCircle className="w-4 h-4 fill-white/20" />
            <span>Order on WhatsApp</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedShop(shop);
            }}
            aria-label="View store details"
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 active:scale-95 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

