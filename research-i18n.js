import {tr,locale} from './i18n.js?v=brand10';
document.title=tr('АГОРА — исследование');
if(locale==='hy'){
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const text=[];while(walker.nextNode())if(!['SCRIPT','STYLE'].includes(walker.currentNode.parentElement?.tagName))text.push(walker.currentNode);
 for(const node of text)node.nodeValue=tr(node.nodeValue);
}
