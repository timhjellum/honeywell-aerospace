const path = require('path')
const fs = require('fs')
const HtmlWebpackPlugin = require('html-webpack-plugin')
const MiniCssExtractPlugin = require('mini-css-extract-plugin')
const isProduction = process.env.NODE_ENV == 'production';
const stylesHandler = isProduction ? MiniCssExtractPlugin.loader : 'style-loader';

// Static files the HTML references directly (not imported through JS),
// so webpack never sees them. Copied as-is into dist/ after every build.
const staticCopies = [
	['artifacts', 'artifacts'],
	['src/images', 'images'],
	['favicon.ico', 'favicon.ico'],
	['manifest.webmanifest', 'manifest.webmanifest'],
	['robots.txt', 'robots.txt'],
	['sitemap.xml', 'sitemap.xml'],
	['skills.json', 'skills.json'],
];

// Overwrites in place (no delete-then-copy), file by file
function copyRecursive(src, dest) {
	if (fs.statSync(src).isDirectory()) {
		fs.mkdirSync(dest, { recursive: true });
		fs.readdirSync(src).forEach((name) => copyRecursive(path.join(src, name), path.join(dest, name)));
	} else {
		fs.copyFileSync(src, dest);
	}
}

class CopyStaticPlugin {
	apply(compiler) {
		compiler.hooks.afterEmit.tap('CopyStaticPlugin', () => {
			const out = compiler.options.output.path;
			staticCopies.forEach(([from, to]) => {
				const src = path.resolve(__dirname, from);
				if (fs.existsSync(src)) copyRecursive(src, path.join(out, to));
			});
		});
	}
}

const config = {
	entry: './src/scripts.js',
	output: {
		path: path.resolve(__dirname, 'dist'),
		assetModuleFilename: 'images/[name][ext][query]',
	},
	devServer: {
		open: true,
		host: 'localhost',
		hot: true,
		// Serve the same static files during `npm run serve`
		static: [
			{ directory: path.resolve(__dirname, 'artifacts'), publicPath: '/artifacts' },
			{ directory: path.resolve(__dirname, 'src/images'), publicPath: '/images' },
			{ directory: __dirname, publicPath: '/', watch: false, serveIndex: false },
		],
	},
	plugins: [
		new HtmlWebpackPlugin({
			template: 'index.html',
		}),
		new CopyStaticPlugin(),
	],
	module: {
		rules: [
			{
				test: /\.(js|jsx)$/i,
				loader: 'babel-loader',
				exclude: /node_modules/,
			},
			{
				test: /\.css$/i,
                use: [stylesHandler, 'css-loader', 'less-loader'],
			},
			{
				test: /\.less$/i,
				use: [stylesHandler, 'css-loader', 'less-loader'],
			},
			{
				test: /\.(woff2?|ttf|eot)(\?v=\w+)?$/,
				type: 'asset/resource',
				generator: {
					filename: 'fonts/[name][ext][query]',
				}
			},
			{
				test: /\.(png|jpg|gif|ico|svg)(\?.*)?$/,
				type: 'asset/resource',
				generator: {
					filename: 'images/[name][ext][query]',
				}
			},

			{
                test: /\.(xml|json|webmanifest|txt)/,
				type: 'asset/resource',
				generator: {
					filename: './[name][ext][query]',
				}
			},

		],
	},
};

module.exports = () => {
	if (isProduction) {
		config.mode = 'production';
		config.plugins.push(new MiniCssExtractPlugin());
	} else {
		config.mode = 'development';
	}
	return config;
};
