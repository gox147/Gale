// Gale 是独立的游戏远程控制「被控端/控制端」运行时。
//
// 它把 gx/agent 能力以外挂模块的方式注册到 Gox 运行时, Gox 主仓只提供运行时
// 与标准库 API (object / vm / stdlib), 不再内嵌任何远程控制业务代码。
//
// 用法:
//
//	gale <脚本.js>            执行被控端或控制端脚本 (内含 import "gx/agent")
//	gale                      启动 REPL (交互式探索 gx/agent API)
//
// 典型流程:
//
//	被控端: gale testdata/agent_game_demo.js
//	控制端: gale testdata/agent_game_viewer.js  (先起中继服务 Gale-Relay)
package main

import (
	"fmt"
	"os"

	// 外挂 gx/agent 模块 —— 这是 Gale 相对纯 Gox 运行时的唯一增量。
	_ "github.com/gox147/Gale/agent"
	"github.com/14752222/Gox/gfx"
	"github.com/14752222/Gox/object"
	"github.com/14752222/Gox/stdlib"
	"github.com/14752222/Gox/vm"
)

const version = "1.0.0"

func main() {
	args := os.Args[1:]
	if len(args) == 0 {
		repl()
		return
	}
	switch args[0] {
	case "version", "--version":
		fmt.Println("Gale " + version + " (gx/agent on Gox runtime)")
		return
	case "help", "--help", "-h":
		printUsage()
		return
	}
	runFile(args[0])
}

func runFile(path string) {
	engine, err := vm.EvalFileVM(path)
	if err != nil {
		fmt.Fprintf(os.Stderr, "%v\n", err)
		os.Exit(1)
	}
	result := engine.LastPopped()
	if result != nil {
		if _, isUndef := result.(*object.Undefined); !isUndef && !gfx.Active() {
			fmt.Println(result.Inspect())
		}
	}
	var loopErr error
	if gfx.Active() {
		loopErr = engine.RunTimersWithPump(gfx.Pump)
	} else {
		loopErr = engine.RunTimers()
	}
	if loopErr != nil {
		fmt.Fprintf(os.Stderr, "timer error: %v\n", loopErr)
		os.Exit(1)
	}
}

func repl() {
	globals := stdlib.SetupGlobals()
	fmt.Println("Gale REPL (gx/agent 已注册)")
	fmt.Println("Type :exit to quit")
	for {
		fmt.Print("> ")
		var line string
		if _, err := fmt.Scanln(&line); err != nil {
			return
		}
		switch line {
		case ":exit", ":quit":
			return
		}
		result, err := vm.EvalWithGlobals(line, globals)
		if err != nil {
			fmt.Println("  " + err.Error())
			continue
		}
		if result != nil {
			if _, isUndef := result.(*object.Undefined); !isUndef {
				fmt.Println(result.Inspect())
			}
		}
	}
}

func printUsage() {
	fmt.Println("Gale — 游戏远程控制被控端/控制端运行时")
	fmt.Println()
	fmt.Println("用法:")
	fmt.Println("  gale <脚本.js>   执行脚本 (gx/agent 已注册)")
	fmt.Println("  gale             启动 REPL")
	fmt.Println("  gale version     显示版本")
}
