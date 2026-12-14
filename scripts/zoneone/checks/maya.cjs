module.exports=async({page,frames,expect})=>{
 await page.waitForFunction(()=>__z1.ctx.state.maya.ready,null,{timeout:60000});
 await page.keyboard.press('KeyM');
 await frames(11);
 expect(await page.evaluate(()=>__z1.ctx.state.maya.pose==='sit'),'Maya sits');
 await page.keyboard.press('KeyM');
 expect(await page.evaluate(()=>!__z1.ctx.state.maya.sit),'Maya follows again');
};
module.exports.system='maya';
