import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import {CATEGORIES} from "@/lib/constants";
import air from "@/assets/offers/jet-los-angeles.jpg";
import sea from "@/assets/hero-slide-yachts.jpg";
import road from "@/assets/category-exotic-cars.jpg";
import estate from "@/assets/hero-slide-properties.jpg";
import business from "@/assets/category-business.jpg";
import island from "@/assets/offers/yacht-ibiza.jpg";

const photos:Record<string,string>={"private-air":air,yachts:sea,"exotic-cars":road,properties:estate,"business-acquisitions":business,"private-islands":island};
export default function CategoriesSection(){
return <section id="categories" className="folio">
 <div className="eyeline">The collection</div>
 <h2>Explore our <em>services.</em></h2>
 <div className="plates">{CATEGORIES.map((c,i)=><Link key={c.id} to={c.href} className="plate">
 <img loading="lazy" src={photos[c.id] || estate} alt=""/>
 <span>0{i+1}</span><h3>{c.name}<ArrowUpRight/></h3>
 </Link>)}</div></section>
}