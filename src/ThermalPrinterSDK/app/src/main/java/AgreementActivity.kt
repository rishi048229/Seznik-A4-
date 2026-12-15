class AgreementActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_agreement)

        findViewById<Button>(R.id.btnAgree).setOnClickListener {
            Toast.makeText(this, "Agreed!", Toast.LENGTH_SHORT).show()
        }

        findViewById<Button>(R.id.btnDisagree).setOnClickListener {
            Toast.makeText(this, "Disagreed!", Toast.LENGTH_SHORT).show()
        }
    }
}
