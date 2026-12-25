import {useState} from "react";
import {ArrowLeft, ArrowRight, ArrowDown, Ship, Plane, CarFront, House, TreePalm, Briefcase} from "lucide-react";
import ConciergeLink from "@/components/offer/ConciergeLink";
import {OFFER} from "../../../shared/offer";
import sea from "@/assets/category-yachts.jpg";
import air from "@/assets/hero-slide-air.jpg";
import road from "@/assets/hero-slide-cars.jpg";
import estate from "@/assets/hero-slide-properties.jpg";
import island from "@/assets/offers/yacht-ibiza.jpg";
import business from "@/assets/category-business.jpg";

const scenes = [
  {label:"Yachts", icon:Ship, image:sea, url:"/yachts/", lead:"Beyond the", accent:"ordinary.", alt:"Motor yacht crossing sunlit water"},
  {label:"Private Air", icon:Plane, image:air, url:"/private-air/", lead:"Above the", accent:"everyday.", alt:"Private aircraft cabin at sunset"},
  {label:"Exotic Cars", icon:CarFront, image:road, url:"/exotic-cars/", lead:"Take the", accent:"long way.", alt:"Exotic sports car overlooking the city"},
  {label:"Properties", icon:House, image:estate, url:"/properties/", lead:"Home, on", accent:"your terms.", alt:"Luxury residence exterior"},
  {label:"Land & Islands", icon:TreePalm, image:island, url:"/private-islands/", lead:"A shore of", accent:"your own.", alt:"Island coastline and clear water"},
  {label:"Business", icon:Briefcase, image:business, url:"/business-acquisitions/", lead:"The next", accent:"chapter.", alt:"Business district at dusk"}
];

export default function HeroSection(){
 const [index,setIndex]=useState(0);
 const current=scenes[index];
 return <section className="voyage" aria-label="Featured experiences" aria-roledescription="carousel">
 <div className="vista">{scenes.map((s,i)=><img key={s.url} src={s.image} alt={s.alt} aria-hidden={i!==index} className={i===index?"show":""} fetchPriority={i===0?"high":"low"}/>)}</div>
 <div className="story">
 <div className="eyeline">Private luxury concierge</div>
 <div aria-live="polite"><h1 key={index}>{current.lead}<br/><em>{current.accent}</em></h1></div>
 <p>Aircraft, yachts, cars, property and businesses.<br/>One concierge for every journey.</p>
 <div className="actions"><a className="luxury-btn-primary" href="#categories">Find your asset<ArrowDown size={18}/></a>
 <ConciergeLink className="concierge"/></div>
 <p className="under">{OFFER.underButton}</p>
 </div>
 <div className="scene-bar">
 <div className="scene-choices">{scenes.map(({label,icon:Icon},i)=><button key={label} aria-pressed={index===i} onClick={()=>setIndex(i)}><Icon size={21} strokeWidth={1.4}/>{label}</button>)}</div>
 <div className="scene-step"><span>0{index+1} <small>/ &nbsp;0{scenes.length}</small></span>
 <button aria-label="Previous experience" onClick={()=>setIndex((index+scenes.length-1)%scenes.length)}><ArrowLeft size={20}/></button>
 <button aria-label="Next experience" onClick={()=>setIndex((index+1)%scenes.length)}><ArrowRight size={20}/></button></div>
 </div></section>
}