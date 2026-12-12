import rows from '../../site/data.json'
import {sitemap} from '../../document.js'
export function GET(){return new Response(sitemap(rows,'https://marvelorder.com'),{headers:{'Content-Type':'application/xml'}})}
