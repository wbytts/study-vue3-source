/*
    打包开发环境
    node scripts/dev.js --format cjs
*/ 
import { resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import esbuild from "esbuild"
import { createRequire } from "node:module"

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const require = createRequire(import.meta.url)

console.log("开始打包")

/**
 * 解析命令行参数
 */
const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        format: {
            type: "string",
            short: "f",
            default: "esm"
        }
    }
})

const format = values.format
const target = positionals.length ? positionals[0] : 'vue'
const entry = resolve(__dirname, `../packages/${target}/src/index.ts`)

/**
 * --format cjs or esm
 */
const outfile = resolve(__dirname, `../packages/${target}/dist/${target}.${format}.js`)

console.log(`values ==>`, values)
console.log(`target ==> ${target}`)
console.log(`entry ==> ${entry}`)
console.log(`outfile ==> ${outfile}`)

const pkg = require(`../packages/${target}/package.json`);
console.log(pkg)

esbuild.context({
    entryPoints: [entry], // 入口文件
    outfile, // 输出文件
    format, // 打包格式 cjs/esm/iife
    platform: format === 'cjs' ? 'node' : 'browser', // 打包平台 node / browser
    sourcemap: true, // 开启 sourcemap 方便调试
    bundle: true, // 把所有的依赖打包到一个文件中
    globalName: pkg.buildOptions.name
}).then(ctx => ctx.watch())
