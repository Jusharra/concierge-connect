import {useState} from "react";
import {Link} from "react-router-dom";
import {ArrowLeft, ArrowRight, ArrowUpRight, ArrowDown, Ship, Plane, CarFront} from "lucide-react";
import sea from "@/assets/category-yachts.jpg";
import air from "@/assets/hero-slide-air.jpg";
import road from "@/assets/hero-slide-cars.jpg";

const scenes = [
  {label:"Yachts", icon:Ship, image:sea, url:"/yachts/", lead:"Beyond the", accent:"ordinary.", alt:"Motor yacht crossing sunlit water"},
  {label:"Private Air", icon:Plane, image:air, url:"/private-air/", lead:"Above the", accent:"everyday.", alt:"Private aircraft cabin at sunset"},
  {label:"Exotic Cars", icon:CarFront, image:road, url:"/exotic-cars/", lead:"Take the", accent:"long way.", alt:"Exotic sports car overlooking the city"}
];

export default function HeroSection(){
 const [index,setIndex]=useState(0);
 const current=scenes[index];
 return <section className="voyage" aria-label="Featured experiences" aria-roledescription="carousel">
 <div className="vista">{scenes.map((s,i)=><img key={s.url} src={s.image} alt={s.alt} aria-hidden={i!==index} className={i===index?"show":""} fetchPriority={i===0?"high":"low"}/>)}</div>
 <div className="story">
 <div className="eyeline">Private luxury concierge</div>
 <div aria-live="polite"><h1 key={index}>{current.lead}<br/><em>{current.accent}</em></h1></div>
 <p>Private jets, yacht charters and exotic cars.<br/>One concierge for every journey.</p>
 <div className="actions"><Link className="luxury-btn-primary" to={current.url}>Explore {current.label}<ArrowUpRight size={18}/></Link>
 <a href="#categories">All services <ArrowDown size={16}/></a></div>
 </div>
 <div className="scene-bar">
 <div className="scene-choices">{scenes.map(({label,icon:Icon},i)=><button key={label} aria-pressed={index===i} onClick={()=>setIndex(i)}><Icon size={21} strokeWidth={1.4}/>{label}</button>)}</div>
 <div className="scene-step"><span>0{index+1} <small>/ &nbsp;03</small></span>
 <button aria-label="Previous experience" onClick={()=>setIndex((index+2)%3)}><ArrowLeft size={20}/></button>
 <button aria-label="Next experience" onClick={()=>setIndex((index+1)%3)}><ArrowRight size={20}/></button></div>
 </div></section>
}