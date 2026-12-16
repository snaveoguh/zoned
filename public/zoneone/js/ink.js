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
