from flask import Flask, render_template
from flask import jsonify, Blueprint, render_template
import json, pathlib

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/homePage')
def homePage():
    return render_template('homePage.html')

@app.route('/dataPage')
def dataPage():
    return render_template('dataPage.html')

@app.route('/bar')
def bar():
    return render_template('bar.html')

@app.route('/bar2')
def bar2():
    return render_template('bar2.html')

@app.route('/country_sunburst')
def country_sunburst():
    return render_template('country_sunburst.html')

charts_bp = Blueprint('charts', __name__, url_prefix='/api')

@charts_bp.route('/country/sunburst')
def country_sunburst():
    path = pathlib.Path("static/moviesData/sunburst_country.json")
    return jsonify(json.loads(path.read_text(encoding='utf8')))

app.register_blueprint(charts_bp)

# 模板路由
@app.route('/country')
def country_page():
    return render_template('country_sunburst.html')

if __name__ == '__main__':
    app.run(debug=True)