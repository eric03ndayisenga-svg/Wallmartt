import walmartHeroBannerPhoto from './walmart_hero_banner_1796436709907.jpg';
import walmartVipRetailPhoto from './walmart_vip_retail_1796436709081.jpg';
import walmartSupportDeskPhoto from './walmart_support_desk_1796436710214.jpg';

// Vibrant commercial Walmart retail photography
import walmartGourmetBurgerPhoto from './walmart_gourmet_burger_1796455009531.jpg';
import walmartColdDrinksPhoto from './walmart_cold_drinks_1796455008630.jpg';
import walmartFreshFoodPhoto from './walmart_fresh_food_1796455007721.jpg';
import walmartVehiclesShowcasePhoto from './walmart_vehicles_showcase_1796455008988.jpg';
import walmartSupermarketGoodsPhoto from './walmart_supermarket_goods_1796455008770.jpg';
import walmartAuthInteriorPhoto from './walmart_login_interior_1796578430479.jpg';
import walmartRegisterStorefrontPhoto from './walmart_register_storefront_1796576785200.jpg';
import walmartElectronicsHubPhoto from './walmart_electronics_hub_1796576786337.jpg';
import walmartAutoDealershipPhoto from './walmart_auto_dealership_1796576786154.jpg';
import walmartBakeryCafePhoto from './walmart_bakery_cafe_1796576786506.jpg';
import walmartMegaMallPlazaPhoto from './walmart_mega_mall_plaza_1796576787131.jpg';
import walmartWalletCommerceHubPhoto from './walmart_wallet_commerce_hub_1796576788909.jpg';

// Dedicated Bonus, Rewards, Check-in & Register rotating showcase photography
import walmartWelcomeBonusPhoto from './walmart_welcome_bonus_1796859891828.jpg';
import walmartGiftVoucherPhoto from './walmart_gift_voucher_1796859892507.jpg';
import walmartCheckinRewardsPhoto from './walmart_checkin_rewards_1796859893322.jpg';
import walmartBonusWheelPrizePhoto from './walmart_bonus_wheel_prize_1796859893778.jpg';
import walmartRegisterShowcaseAPhoto from './walmart_register_showcase_a_1796859893483.jpg';
import walmartRegisterShowcaseBPhoto from './walmart_register_showcase_b_1796859894063.jpg';

const svgUri = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

// Crisp Walmart emerald green & white 6-ray spark emblem
export const walmartBrandLogo = svgUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <circle cx="60" cy="60" r="56" fill="#ffffff" stroke="#059669" stroke-width="5"/>
  <g fill="#059669">
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(0 60 60)"/>
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(120 60 60)"/>
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(240 60 60)"/>
  </g>
  <g fill="#10b981">
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(60 60 60)"/>
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(180 60 60)"/>
    <rect x="54.5" y="22" width="11" height="23" rx="5.5" transform="rotate(300 60 60)"/>
  </g>
</svg>
`);

// Primary photographic slots across Home, Login, Register, Wallet/Billing, Support
export const walmartHeroBanner = walmartHeroBannerPhoto;
export const walmartAuthBackdrop = walmartAuthInteriorPhoto;
export const walmartRegisterBay = walmartRegisterShowcaseAPhoto;
export const walmartRegisterSlides: string[] = [
  walmartRegisterShowcaseAPhoto,
  walmartRegisterShowcaseBPhoto,
  walmartRegisterStorefrontPhoto,
  walmartMegaMallPlazaPhoto,
  walmartVehiclesShowcasePhoto,
  walmartBakeryCafePhoto,
];
export const walmartSupportDesk = walmartSupportDeskPhoto;
export const walmartWalletCommerceHub = walmartWalletCommerceHubPhoto;

// 10 unique retail product photographs for VIP1 - VIP10 (zero duplicates)
export const walmartVipRetail = walmartGourmetBurgerPhoto;
export const walmartDeliveryFleet = walmartColdDrinksPhoto;
export const walmartVip3CartHub = walmartFreshFoodPhoto;
export const walmartVip4LockerWall = walmartVehiclesShowcasePhoto;
export const walmartVip5ConveyorSort = walmartSupermarketGoodsPhoto;
export const walmartVip6ColdChain = walmartVipRetailPhoto;
export const walmartVip7RoboticGrid = walmartElectronicsHubPhoto;
export const walmartVip8Superstore = walmartAutoDealershipPhoto;
export const walmartVip9FreightWing = walmartBakeryCafePhoto;
export const walmartVip10Flagship = walmartMegaMallPlazaPhoto;

// Showcase photography for secondary views, bonuses & modals (all real photos)
export const walmartMineLounge = walmartSupermarketGoodsPhoto;
export const walmartRechargeKiosk = walmartWalletCommerceHubPhoto;
export const walmartTeamFleet = walmartVehiclesShowcasePhoto;
export const walmartTasksHub = walmartMegaMallPlazaPhoto;
export const walmartAboutHq = walmartMegaMallPlazaPhoto;
export const walmartWithdrawVault = walmartColdDrinksPhoto;

// Bonus, Voucher, Check-in, Lucky Wheel, FAQ & App Download photos
export const walmartWelcomeArrival = walmartWelcomeBonusPhoto;
export const walmartRedemptionCard = walmartGiftVoucherPhoto;
export const walmartCheckinBay = walmartCheckinRewardsPhoto;
export const walmartLuckyWheelHero = walmartBonusWheelPrizePhoto;
export const walmartFaqGuideHero = walmartCheckinRewardsPhoto;
export const walmartDownloadAppHero = walmartRegisterStorefrontPhoto;
export const walmartEmptyUnitsHero = walmartBonusWheelPrizePhoto;
