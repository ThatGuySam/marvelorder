import { RADIUS, randomStream } from "./plan.js";

const { sin, cos, abs, floor, max, min, PI } = Math;
const smooth = t => t*t*(3-2*t);
const step = (a,b,x) => smooth(min(1,max(0,(x-a)/(b-a))));
const mix = (a,b,t) => a+(b-a)*t;
const noise = (() => {
    const random = randomStream(806);
    const cells = Float32Array.from({length: 256*256},()=>random()*2-1);
    const sample = (i,j) => cells[(i&255)+(j&255)*256];
    return (x,z)=>{
        const a=floor(x), b=floor(z), u=smooth(x-a), v=smooth(z-b);
        return mix(mix(sample(a,b),sample(a+1,b),u),mix(sample(a,b+1),sample(a+1,b+1),u),v);
    };
})();

// A flat floor for the walls, rolling foothills then successive alpine ridges.
// Vary the bearing and height of each ridge to avoid a circular crater profile.
export function elevation(x,z,r = Math.hypot(x,z)) {
    if(r<=RADIUS+14) return -.4;
    let u=x/820+3.8, v=z/820+17.1, value=0, a=1;
    for (let k=0;k<7;k++) {
        value += (1-abs(noise(u,v)))*a;
        const old = u;
        u = u*1.65+v*1.29+9.4;
        v = v*1.65-old*1.29-7.2;
        a *= .53;
    }
    const waves = noise(x/1400+35,z/1400);
    const shelf = step(1350,3900,r+520*waves);
    const mountain = 215+max(.05,value-.76)*(440+.067*r)+210*waves;
    const foothill = 29*noise(x/212,z/212)+43*noise(x/344,z/312)+value*27;
    const road = step(13,48,min(abs(x),abs(z)))+(1-step(13,48,min(abs(x),abs(z))))*step(1540,2100,r);
    return -.4+step(RADIUS+14,1310,r)*mix(foothill,mountain,shelf)*road;
}

export function valley(small) {
    const sides = small?320:512, rows = small?125:175;
    const positions = new Float32Array((rows+1)*sides*3);
    const indices = new (positions.length/3>65535 ? Uint32Array : Uint16Array)(rows*sides*6);
    const full = Math.PI*2;
    const random = randomStream(420);
    for(let j=0;j<=rows;j++) {
        const p=j/rows;
        const r = 898+p*1500+p*p*3400+p**5*7000;
        for(let i=0;i<sides;i++) {
            const n=j*sides+i;
            const a=(i+(random()-.5)*.46)*full/sides;
            const d = r+(random()-.5)*(.3+15*p);
            const x=sin(a)*d,z=cos(a)*d;
            positions.set([x,elevation(x,z,d),z],n*3);
            if(!j) continue;
            const k=j*sides+(i+1)%sides;
            indices.set([n-sides,n,k, n-sides,k,k-sides],(n-sides)*6);
        }
    }
    const trees = [];
    const count=small ? 14200:25900;
    for(let i=0;i<count;i++) {
        const a = random()*2*PI;
        const r = RADIUS+17+random()**1.44*1320;
        const x=r*sin(a), z=r*cos(a);
        if(min(abs(x),abs(z))<24 && r<1600) continue;
        const y=elevation(x,z,r);
        const h=(13+random()*18)*(1+max(0,r-1120)/1620);
        const stand=noise(x/133,z/133)+random()*.58;
        const kind = stand>.48 ? 1 : random()>.54 ? 0:3;
        trees.push(x,y-4,z,h,h*(kind===1?.79:1.2),kind,random(),random());
    }
    return { positions, indices, trees:new Float32Array(trees) };
}
