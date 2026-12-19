import {useState} from "react";
import {Plus} from "lucide-react";
import photo from "@/assets/offers/property-malibu.jpg";
const steps=[
 ["Share your plans","Tell us where you’re heading, when you want to travel and what matters most to you."],
 ["Review your options","Compare the itinerary, starting prices and terms for your trip. Ask us to refine any detail before you decide."],
 ["Reserve your experience","Where offered, pay the booking deposit online. Availability is subject to operator confirmation. Pay the remaining balance directly to the operator when you meet."]
];
export default function HowItWorksSection(){
 const [open,setOpen]=useState(0);
 return <section className="guide"><img src={photo} alt="A beachfront residence along the Malibu coast" loading="lazy"/>
 <div><div className="eyeline">How it works</div><h2>Your journey,<br/><em>step by step.</em></h2>
 {steps.map(([name,copy],i)=><div className="chapter" key={name}>
 <button aria-expanded={i===open} aria-controls={"step-"+i} onClick={()=>setOpen(open===i?-1:i)}><small>0{i+1}</small>{name}<Plus size={19}/></button>
 <div id={"step-"+i} aria-hidden={i!==open}><p>{copy}</p></div></div>)}</div></section>
}