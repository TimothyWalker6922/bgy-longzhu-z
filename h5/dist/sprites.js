// Hand-drawn pixel sprites, rendered without interpolating the pixels.
const sprites={
  hero:[
    '       #####         ',
    '     ##nnnnn###      ',
    '   ##njjjjnjnnn#     ',
    '  #njnnbbbnnbnnn##   ',
    '  #bnnbnnnnnnbnnnn#  ',
    ' #bnnbnnnnnnnnnn##   ',
    ' #nnnnnnn#nn#nnnn#   ',
    ' #nnnnnn#x##s##n#    ',
    ' #nnnn##sllllll#     ',
    '  #nnm#llssllsss#    ',
    '  #mmn#l##nn##nn##   ',
    '  #sln##wntw#l#wt#   ',
    '   #sl#wwntw#l#wt#   ',
    '   #xsl#####sl####   ',
    '    #xsllllllls#     ',
    '     #xsslllnl#      ',
    '    #bd#xxxx##       ',
    '   #dggwrssrw##      ',
    '  #dgwwgwrwrdgd#     ',
    '  #ddggdwyywdgd#     ',
    ' #bddddbwywwdd#l#    ',
    '  #ssslbwwwgdb#s#    ',
    '  #slll#ggggdb##     ',
    '   #ss#bnnnnb#       ',
    '    ##dbb##bb#       ',
    '    #bbb# #dbb#      ',
    '   #wwgg# #wwgg#     ',
    '   #nnnn# #nnnn#     '],
  crab:[
    '  ##    #     #       ##   ',
    ' #a#   #a#   #a#   #  #a#  ',
    '#oa#   #o##y##o#  #a# #ao# ',
    '#or#  #ryyyyyyyr# #o##roo# ',
    '#ro###oyaaaayaayr#ro#royr# ',
    ' #ra#rayyooooooyao#oyyar#  ',
    '  #rroro#oaaao#oor#ora##   ',
    '   #rr#nn#ooo#nn#orro#     ',
    '  #oo#nyyynnnnyyyn#ro##    ',
    ' #rrr#nwwynnnnywwn#oroo#   ',
    ' #r#ro#nnnooonnnn#or##rr#  ',
    '#o##rorroaayyarroor#o##o#  ',
    '## #r#n#rraaarrr#n##r# ##  ',
    '  #o#   ########    #o#    ',
    '  ##                 ##    '],
  bird:[
    '      #w#    ',
    '     #c#  #  ',
    '   ##cc###c# ',
    '  #cgggccc#  ',
    '# #cw#cgccg# ',
    '#yycw#cgddc# ',
    ' #wwwwgddgg# ',
    '  #wwwwgdd#  ',
    '   ##www##   ',
    '     #y#y#   '],
  badge:[
    ' #r#    #r# ',
    ' #rr#  #rr# ',
    '  #rr##rr#  ',
    '   #rrrr#   ',
    ' ########## ',
    ' #gggggggg# ',
    ' #wwwwwwww# ',
    ' #wnnwnnnw# ',
    ' #wnnwwwww# ',
    ' #wwwwnnnw# ',
    ' #wwwwwwww# ',
    ' ########## '],
  shell:[
    '    ####   ',
    '   #wwcc#  ',
    '  #wccggc# ',
    ' #wcggccgd#',
    '#cyycgwcgd#',
    '#wywcgcgdd#',
    ' #ccgggdd# ',
    '  #ccddd#  ',
    '   #####   '],
  scope:[
    '    ###   ###',
    '   #ggg###ggg#',
    '  #bnnnddnnnb#',
    ' #gggbnnnbgggb#',
    '#ncccn#b#ncccn#',
    '#cwggc###cwggc#',
    '#cggdc# #cggdc#',
    ' #ccd#   #ccd# ',
    '  ###     ###  ']
}
const colors={'#':'#11192c',n:'#24304a',b:'#435371',m:'#788aa1',j:'#4d5a73',s:'#ffb579',x:'#b56358',l:'#ffda9e',w:'#fffbe1',t:'#111a29',g:'#338bea',d:'#2354ad',y:'#ffe663',c:'#4de9fa',o:'#fa6138',a:'#ffac3c',r:'#bc3538'}
let graphics={}
function sprite(k){
 if(graphics[k])return graphics[k]
 let rows=sprites[k],path={},w=Math.max(...rows.map(r=>r.length))
 for(let y=0;y<rows.length;y++){
  for(let x=0;x<rows[y].length;x++){
    let c=rows[y][x]
    if(colors[c])path[c]=(path[c]||'')+'M'+x+' '+y+'h1v1h-1Z'
  }
 }
 let paths=Object.entries(path).map(([key,val])=>'<path fill="'+colors[key]+'" d="'+val+'"/>').join('')
 return graphics[k]='<svg aria-hidden="true" class="pixel '+k+'" shape-rendering="crispEdges" viewBox="0 0 '+w+' '+rows.length+'">'+paths+'</svg>'
}
const icons={
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 journal:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14M5 9l4 1m6 0 4-1"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 sun:'<path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/><circle cx="12" cy="12" r="5" fill="currentColor"/>',
 lake:'<path d="M2 13q2 2 5 0t5 0 5 0 5 0M2 18q2 2 5 0t5 0 5 0 5 0M6 7l4-4 5 5m-3 1 4-5 4 4"/>',
 ridge:'<path d="M2 19 9 6l4 7 4-9 6 15ZM6 12l3 2 3-2m3-3 2 2 2-2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 marker:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 shield:'<path d="M12 2 3 6l2 10 7 6 7-6 2-10zM12 2v19"/>',
 bolt:'<path d="m14 1-11 13h7l-1 9 12-14h-8z" fill="currentColor"/>',
 radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12 19 4"/>',
 power:'<path d="M4 18 2 8l6 4 4-9 4 9 6-4-2 10H4zm0 3h16"/>',
 replay:'<path d="M4 10a8 8 0 1 1 1 7M3 4v7h7"/>',
 sight:'<path d="M2 12q10-14 20 0-10 14-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 return:'<path d="M4 20V4l5-1 6 3 5-1v15l-5 1-6-3zM9 3v15m6-12v15"/>'
}
function icon(id){return '<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>'}
