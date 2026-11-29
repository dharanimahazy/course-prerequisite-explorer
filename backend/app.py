import json
import os
from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import networkx as nx
from pyvis.network import Network

app = Flask(__name__)
CORS(app)

DATA_FILE = "courses.json"

def load_graph():
    with open(DATA_FILE, "r") as f:
        data = json.load(f)
    G = nx.DiGraph()
    for c in data["courses"]:
        G.add_node(c["id"], **c)
    for e in data["edges"]:
        G.add_edge(e["source"], e["target"])
    return G, data

@app.route("/api/graph", methods=["GET"])
def get_graph():
    G, data = load_graph()
    is_dag = nx.is_directed_acyclic_graph(G)
    return jsonify({
        "courses": data["courses"],
        "edges": data["edges"],
        "is_valid_dag": is_dag,
        "total_courses": G.number_of_nodes(),
        "total_links": G.number_of_edges()
    })

@app.route("/api/course/<course_id>/trace", methods=["GET"])
def trace_course(course_id):
    G, _ = load_graph()
    if course_id not in G:
        return jsonify({"error": "Course not found"}), 404
    
    # Upstream: All prerequisites needed before this course
    ancestors = list(nx.ancestors(G, course_id))
    # Downstream: All courses unlocked after this course
    descendants = list(nx.descendants(G, course_id))
    # Direct prerequisites
    direct_prereqs = list(G.predecessors(course_id))
    
    return jsonify({
        "course_id": course_id,
        "direct_prerequisites": direct_prereqs,
        "all_prerequisites": ancestors,
        "unlocked_courses": descendants
    })

@app.route("/api/export-pyvis", methods=["GET"])
def export_pyvis():
    G, _ = load_graph()
    net = Network(
        height="100vh",
        width="100%",
        bgcolor="#060913",
        font_color="#ffffff",
        directed=True
    )

    color_map = {
        "Math": {"background": "#1e293b", "border": "#f59e0b"},
        "Core": {"background": "#1e293b", "border": "#38bdf8"},
        "AI": {"background": "#1e293b", "border": "#a855f7"},
    }

    for node_id, attrs in G.nodes(data=True):
        colors = color_map.get(attrs.get("category"), {"background": "#1e293b", "border": "#38bdf8"})
        net.add_node(
            node_id,
            label=f"SEM {attrs['sem']} | {node_id}\n{attrs['name']}",
            title=f"{attrs['name']} ({attrs['credits']} Credits)\n{attrs['desc']}",
            level=attrs["sem"],  # Sem 1 to Sem 6 neat-ah line-up aagum
            shape="box",
            margin=12,
            borderWidth=2,
            color={
                "background": colors["background"],
                "border": colors["border"],
                "highlight": {"background": "#f59e0b", "border": "#fbbf24"},
            },
            font={"color": "#ffffff", "size": 15, "face": "Segoe UI", "bold": True},
        )

    for src, dst in G.edges():
        net.add_edge(
            src,
            dst,
            color={"color": "#64748b", "highlight": "#f59e0b"},
            width=2,
            arrows="to",
            smooth={"type": "cubicBezier", "forceDirection": "horizontal", "roundness": 0.4},
        )

    # Left-to-Right Hierarchical Layout (No messy tangled circles)
    net.set_options("""
    {
      "layout": {
        "hierarchical": {
          "enabled": true,
          "direction": "LR",
          "sortMethod": "directed",
          "levelSeparation": 300,
          "nodeSpacing": 130,
          "treeSpacing": 160
        }
      },
      "physics": {
        "enabled": false
      },
      "interaction": {
        "hover": true,
        "navigationButtons": true,
        "zoomView": true
      }
    }
    """)

    output_path = "course_graph_pyvis.html"
    net.save_graph(output_path)
    return send_file(output_path, as_attachment=True)

    color_map = {"Math": "#f59e0b", "Core": "#38bdf8", "AI": "#a855f7"}
    for node_id, attrs in G.nodes(data=True):
        net.add_node(
            node_id,
            label=f"{node_id}\n{attrs['name']}",
            title=f"Sem {attrs['sem']} | {attrs['credits']} Credits\n{attrs['desc']}",
            color=color_map.get(attrs.get("category"), "#38bdf8"),
            size=25
        )
    for src, dst in G.edges():
        net.add_edge(src, dst, color="#64748b", arrows="to")

    output_path = "course_graph_pyvis.html"
    net.save_graph(output_path)
    return send_file(output_path, as_attachment=True)

if __name__ == "__main__":
    app.run(debug=True, port=5000)