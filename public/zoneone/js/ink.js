// Negative coverage marks only the cast on the linear half float surface.
// Edges stay attached through animation, without a duplicate skinned shell.
export const contours = `
vec3 inkLine(sampler2D frame, vec2 uv, vec3 paint){
 vec4 a=texture(frame,uv);
 if(a.a>=0.)return paint;
 vec2 texel=1./vec2(textureSize(frame,0));
 float pen=clamp(1./texel.y*.002,.92,2.8);
 float line=0.;
 for(int j=0;j<4;j++){
  vec2 offset=j<2?vec2(1.,0.):vec2(0.,1.);
  offset*=j%2==0?1.:-1.;
  vec4 b=texture(frame,uv+offset*texel*pen);
  float rel=length(a.rgb-b.rgb)/(.08+length(a.rgb)+length(b.rgb));
  line=max(line,max(smoothstep(-.78,.05,b.a),.68*smoothstep(.46,.85,rel)));
 }
 return mix(paint,vec3(.006,.002,.011),line);
}`;
export function cel(fragment, isPlayer = false, mark = true) {
  return fragment.replace(
    '#include <opaque_fragment>',
    `
 float celLight=dot(geometryNormal,normalize(vec3(-.52,.69,.56)));
 float celEdge=abs(dot(geometryNormal,geometryViewDir));
 vec3 baseDye=diffuseColor.rgb;
 vec3 bands=vec3(.29,.21,.39)+vec3(.64,.58,.45)*smoothstep(-.085,-.045,celLight)+vec3(.41,.39,.25)*smoothstep(.57,.61,celLight);
 vec3 localLight=min(outgoingLight,baseDye*1.9+.014);
 outgoingLight=baseDye*bands*${isPlayer ? '.67' : '.90'}+localLight*${isPlayer ? '.38' : '.17'};
 outgoingLight+=vec3(.22,.14,.06)*step(.21,geometryNormal.x)*(1.-smoothstep(.16,.2,celEdge));
 outgoingLight=mix(vec3(.005,.002,.01),outgoingLight,smoothstep(.05,.085,celEdge));
 #include <opaque_fragment>
 ${mark ? "gl_FragColor.a=-1.;" : ""}
`,
  );
}

// Inverse view distance varies linearly across a flat wall. Its second
// difference isolates corners without drawing stripes on a receding road.
// Draw on the near side only, so two neighbouring roofs share one contour.
export const scenery = `
float invZ(vec2 uv){
  return max(.00001,streetInv[2].w*(texture(streetDepth,uv).r*2.-1.)+streetInv[3].w);
}
vec3 paintedWorld(vec2 uv,vec3 c){
  // Barrel distortion produces fractional pixel coordinates. Centre the
  // nearest-depth stencil and keep opposite taps equidistant. Otherwise a
  // flat plane alternates between a one- and two-pixel slope across the lens.
  vec2 size=vec2(textureSize(streetDepth,0));
  uv=(floor(uv*size)+.5)/size;
  float z=invZ(uv);
  vec2 pen=round(clamp(size.y*.00175,1.,3.))/size;
  vec2 dx=vec2(pen.x,0.),dy=vec2(0.,pen.y);
  vec4 sampleZ=vec4(invZ(uv+dx),invZ(uv-dx),invZ(uv+dy),invZ(uv-dy));
  vec4 edges=(z-sampleZ)/max(z,.0007);
  float jump=max(max(edges.x,edges.y),max(edges.z,edges.w));
  float corner=max(abs(edges.x+edges.y),abs(edges.z+edges.w));
  float nearField=smoothstep(.0018,.029,z);
  float silhouette=smoothstep(.032,.19,jump)*smoothstep(.018,.07,corner);
  float fold=smoothstep(.004,.025,corner)*smoothstep(.001,.009,jump);
  float line=max(silhouette,fold*.65)*(.48+.52*nearField);
  // Preserve luminous signs and the soft atmospheric depth beyond the ink.
  float y=dot(c,vec3(.24,.65,.11));
  float paper=smoothstep(.23,.78,y);
  float value=sqrt(max(y,0.));
  float v=value*8.;
  float tier=(floor(v)+smoothstep(.36,.64,fract(v)))/8.;
  float wash=1.-paper;
  float tone=mix(value,tier,.43*nearField*wash*smoothstep(.04,.13,value));
  vec3 dye=mix(vec3(y),c,1.28);
  dye*=mix(vec3(.80,.94,1.18),vec3(1.14,1.04,.87),smoothstep(.14,.61,value));
  dye*=tone*tone/max(y,.0001);
  dye+=vec3(.002,.003,.009)*wash;
  vec3 ink=vec3(.0016,.0011,.005)+.032*c;
  return mix(mix(dye,c,paper),ink,line*(1.-.74*paper));
}`;
