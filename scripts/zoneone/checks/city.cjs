module.exports=async({page,expect})=>{
 expect(await page.evaluate(()=>__z1.ctx.state.city.ready && __z1.scene.getObjectByName('tenements').count>300),'estate rendered');
};
