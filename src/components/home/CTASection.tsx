import {Link} from "react-router-dom";
import {ArrowUpRight} from "lucide-react";
import photo from "@/assets/hero-luxury.jpg";
export default function CTASection(){
return <section className="finale" style={{backgroundImage:"linear-gradient(#04121355,#041213aa),url("+photo+")"}}>
<h2>Where <em>next?</em></h2><Link className="luxury-btn-primary" to="/quote/">Get a Quote <ArrowUpRight size={18}/></Link></section>
}