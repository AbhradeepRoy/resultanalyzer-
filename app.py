import streamlit as st
import pandas as pd
import matplotlib.pyplot as plt
import io

# --- Helper Functions ---

def load_data(uploaded_file):
    """
    Loads CSV data and automatically detects subject columns.
    Subject columns are all columns except 'Name'.
    """
    try:
        df = pd.read_csv(uploaded_file)
        if 'Name' not in df.columns:
            st.error("CSV must contain a 'Name' column.")
            return None, []
        
        # Detect subjects (columns that are numeric and not 'Name')
        subjects = [col for col in df.columns if col != 'Name' and pd.api.types.is_numeric_dtype(df[col])]
        
        if not subjects:
            st.warning("No numeric subject columns detected. Please ensure subjects have numeric marks.")
        
        return df, subjects
    except Exception as e:
        st.error(f"Error loading file: {e}")
        return None, []

def process_results(df, subjects, pass_marks):
    """
    Performs data analysis: Total, Rank, Pass/Fail, Topper, Subject Averages.
    """
    # Calculate Total Marks
    df['Total'] = df[subjects].sum(axis=1)
    
    # Calculate Percentage (Assuming max 100 per subject for simplicity, or just use absolute average)
    df['Average'] = df[subjects].mean(axis=1)
    
    # Generate Rank (Descending order of Total)
    df['Rank'] = df['Total'].rank(ascending=False, method='min').astype(int)
    
    # Pass/Fail Logic
    # A student passes if they score >= pass_marks in ALL subjects
    df['Status'] = df[subjects].apply(lambda row: 'Pass' if all(val >= pass_marks for val in row) else 'Fail', axis=1)
    
    return df

# --- UI Setup ---

st.set_page_config(page_title="College Result Analyzer", layout="wide")

st.title("🎓 College Result Analyzer")
st.markdown("---")

# 1. File Upload
st.sidebar.header("Upload Data")
uploaded_file = st.sidebar.file_uploader("Upload your result CSV", type=["csv"])

# 2. Configuration
st.sidebar.header("Settings")
pass_marks = st.sidebar.number_input("Minimum Pass Marks", min_value=0, max_value=100, value=40)
top_n = st.sidebar.slider("View Top N Students", 1, 50, 5)

if uploaded_file is not None:
    df, subjects = load_data(uploaded_file)
    
    if df is not None and subjects:
        # Process the data
        df = process_results(df, subjects, pass_marks)
        
        # Tabs for better organization
        tab1, tab2, tab3 = st.tabs(["📊 Overview", "🏆 Rank List", "📈 Subject Analysis"])
        
        with tab1:
            st.header("Results Overview")
            
            # Key Metrics
            col1, col2, col3, col4 = st.columns(4)
            
            total_students = len(df)
            passed_students = len(df[df['Status'] == 'Pass'])
            pass_rate = (passed_students / total_students) * 100
            overall_topper = df.sort_values(by='Total', ascending=False).iloc[0]
            
            col1.metric("Total Students", total_students)
            col2.metric("Passed", passed_students)
            col3.metric("Pass Rate", f"{pass_rate:.1f}%")
            col4.metric("Overall Topper", overall_topper['Name'])
            
            st.divider()
            
            # Top 5 Comparison
            st.subheader(f"Top {top_n} Students Comparison")
            top_df = df.sort_values(by='Rank').head(top_n)
            
            fig, ax = plt.subplots(figsize=(10, 5))
            ax.bar(top_df['Name'], top_df['Total'])
            ax.set_ylabel("Total Marks")
            ax.set_title(f"Top {top_n} Students by Total Marks")
            st.pyplot(fig)
            
            # Pass vs Fail Pie Chart
            st.subheader("Pass vs Fail Distribution")
            status_counts = df['Status'].value_counts()
            fig2, ax2 = plt.subplots()
            ax2.pie(status_counts, labels=status_counts.index, autopct='%1.1f%%', startangle=90)
            ax2.axis('equal')
            st.pyplot(fig2)

        with tab2:
            st.header("🏆 Detailed Rank List")
            st.dataframe(df.sort_values(by='Rank'), use_container_width=True)
            
            # Download Button
            csv = df.to_csv(index=False).encode('utf-8')
            st.download_button(
                label="📥 Download Analyzed Results as CSV",
                data=csv,
                file_name='college_results_analyzed.csv',
                mime='text/csv',
            )

        with tab3:
            st.header("Subject-wise Performance")
            
            subject_stats = []
            for sub in subjects:
                avg = df[sub].mean()
                topper_row = df.sort_values(by=sub, ascending=False).iloc[0]
                subject_stats.append({
                    "Subject": sub,
                    "Average": avg,
                    "Topper": topper_row['Name'],
                    "Max Marks": topper_row[sub]
                })
            
            stats_df = pd.DataFrame(subject_stats)
            
            # Identify Difficulty
            # Sort by average ascending (lower average = harder)
            stats_df = stats_df.sort_values(by='Average')
            
            col1, col2 = st.columns([2, 1])
            
            with col1:
                st.subheader("Average Marks per Subject")
                fig3, ax3 = plt.subplots(figsize=(8, 4))
                ax3.bar(stats_df['Subject'], stats_df['Average'])
                ax3.set_ylabel("Average Marks")
                st.pyplot(fig3)
                
            with col2:
                st.subheader("Subject Difficulty")
                st.info(f"💪 Hardest Subject: **{stats_df.iloc[0]['Subject']}** (Avg: {stats_df.iloc[0]['Average']:.1f})")
                st.success(f"☀️ Easiest Subject: **{stats_df.iloc[-1]['Subject']}** (Avg: {stats_df.iloc[-1]['Average']:.1f})")
            
            st.subheader("Subject-wise Toppers")
            st.table(stats_df)

else:
    st.info("👋 Welcome! Please upload a CSV file from the sidebar to begin analysis.")
    st.write("Exmaple CSV Format:")
    st.code("Name, Math, Physics, Chemistry, English\nJohn, 85, 90, 78, 88\nAlice, 92, 88, 95, 90")

# --- Instructions for Running ---
# To run this app:
# 1. Install dependencies: pip install streamlit pandas matplotlib
# 2. Save this file as app.py
# 3. Run: streamlit run app.py
