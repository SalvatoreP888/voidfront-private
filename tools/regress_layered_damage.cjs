'use strict';const assert=require('node:assert/strict'),D=require('../modular/js/55-layered-damage.js');let checks=0;
const volume=()=>({nx:5,ny:3,nz:1,plane:15,mat:new Uint8Array(15),hp:new Uint8Array(15)});
const v=volume();v.mat[5]=1;v.hp[5]=100;v.mat[6]=7;v.hp[6]=40;v.mat[7]=5;v.hp[7]=60;
function hit(energy,extra={}){const result=D.resolve(v,{x:.01,y:1.5,dx:1,dy:0,energy,units:1,penetration:.5,...extra});assert(Math.abs(result.spent+result.dissipated+result.escaped+result.residual-energy)<1e-7);checks++;return result;}
let r=hit(100);assert(r.losses.every(([i])=>i===5));assert.equal(r.residual,0);checks+=2;
r=hit(170);assert(r.losses.some(([i])=>i===6));assert(!r.losses.some(([i])=>i===7));checks+=2;
r=hit(300);assert(r.losses.some(([i])=>i===7));assert(r.residual>0);checks+=2;
r=hit(300,{mode:'contact',spall:false});assert(r.losses.every(([i])=>i===5));assert(r.residual>0);checks+=2;
r=hit(300,{mode:'contact'});assert(r.spent<=300&&r.residual<145);checks++;
const empty=volume();r=D.resolve(empty,{x:1.5,y:1.5,dx:1,dy:0,energy:200,mode:'internal'});assert(Math.abs(r.escaped-200)<1e-7);assert.equal(r.losses.length,0);checks+=2;
r=hit(100,{allowed:new Set([6])});assert.equal(r.losses.length,0);assert.equal(r.dissipated,100);checks+=2;
r=hit(100,{wear:Float64Array.from({length:15},(_,i)=>i===5?99:0)});assert(r.losses.some(([i])=>i===6));checks++;
const before=Array.from(v.hp);for(let n=1;n<=100;n++)for(const mode of ['contact','ray','blast','internal']){r=hit(n*3.14159,{mode,dx:Math.cos(n),dy:Math.sin(n)});assert(r.losses.every(([i,loss])=>loss>=0&&loss<=v.hp[i]+1e-8));checks++;}assert.deepEqual(Array.from(v.hp),before);checks++;
assert.equal(D.condition(1,1),'operational');assert.equal(D.condition(.5,1),'degraded');assert.equal(D.condition(.2,1),'disabled');assert.equal(D.condition(0,1),'destroyed');assert(D.output(.3)<D.output(.8));checks+=5;
const outside=D.resolve(v,{x:-4,y:1.5,dx:1,dy:0,energy:100,units:1,penetration:.5});assert(outside.spent>0);assert.equal(outside.residual,0);assert(outside.losses.every(([i])=>i===5));checks+=3;
console.log('PASS '+checks+' layered armor, residual energy, obstruction, spall, blast and failure checks');
